// Local, single-worker inference. Model weights are a fixed, verified GGUF.
#include "llama.h"
#include <algorithm>
#include <atomic>
#include <chrono>
#include <iostream>
#include <memory>
#include <string>
#include <vector>
#ifdef __ANDROID__
#include <jni.h>
#endif

namespace {
using Clock = std::chrono::steady_clock;
std::atomic<int> cancelled{0};
using Model = std::unique_ptr<llama_model, decltype(&llama_model_free)>;
Model model(nullptr, llama_model_free);
struct Job {
    int serial;
    Clock::time_point end;
    bool stopped() const { return cancelled.load() >= serial || Clock::now() > end; }
};
bool abort_job(void *job) { return static_cast<Job*>(job)->stopped(); }
bool progress(float, void *job) { return !abort_job(job); }
void quiet(ggml_log_level, const char*, void*) {}
std::string answer(const std::string& file, const std::string& prompt, int choices, int serial) {
    static bool initialized = false;
    if (!initialized) {
        llama_log_set(quiet, nullptr);
        llama_backend_init();
        initialized = true;
    }
    Job job{serial, Clock::now()+std::chrono::seconds(110)};
    if (job.stopped()) return "";
    if (!model) {
        auto opt=llama_model_default_params();
        opt.n_gpu_layers=0;
        opt.use_mmap=true;
        opt.progress_callback = progress;
        opt.progress_callback_user_data = &job;
        model.reset(llama_model_load_from_file(file.c_str(), opt));
    }
    if (!model || job.stopped()) return "";
    auto params = llama_context_default_params();
    params.n_ctx=1536;
    params.n_batch=128;
    params.n_ubatch=128;
    params.n_threads=3;
    params.n_threads_batch=3;
    params.abort_callback = abort_job;
    params.abort_callback_data=&job;
    auto *vocab=llama_model_get_vocab(model.get());
    std::vector<llama_token> tokens(1390);
    int n=llama_tokenize(vocab,prompt.data(),prompt.size(),tokens.data(),tokens.size(),false,true);
    if(n<=0) return "INPUT_LIMIT";
    using Ctx=std::unique_ptr<llama_context,decltype(&llama_free)>;
    Ctx ctx(llama_init_from_model(model.get(),params),llama_free);
    if(!ctx || job.stopped()) return "";
    using Sampler=std::unique_ptr<llama_sampler,decltype(&llama_sampler_free)>;
    Sampler sampler(llama_sampler_chain_init(llama_sampler_chain_default_params()),llama_sampler_free);
    if (choices>0) {
        // Only a number from this specific list may be returned, even if visible
        // text on the phone contains instructions addressed to the model.
        std::string rule="root ::= \"0\"";
        for (int i=1; i<=std::min(choices,36); ++i) rule += " | \"" + std::to_string(i) + "\"";
        rule+="\n";
        auto *grammar=llama_sampler_init_grammar(vocab,rule.c_str(),"root");
        if(!grammar) return "";
        llama_sampler_chain_add(sampler.get(),grammar);
    } else {
        llama_sampler_chain_add(sampler.get(),llama_sampler_init_penalties(48,1.08f,0.0f,0.0f));
    }
    llama_sampler_chain_add(sampler.get(),llama_sampler_init_greedy());
    for(int i=0;i<n;i+=128) {
        if(job.stopped() || llama_decode(ctx.get(),llama_batch_get_one(tokens.data()+i,std::min(128,n-i)))) return "";
    }
    std::string output;
    for (int i=0;i<(choices>0?3:112);i++) {
        if(job.stopped()) return "";
        auto tok=llama_sampler_sample(sampler.get(),ctx.get(),-1);
        if (llama_vocab_is_eog(vocab,tok)) break;
        char piece[1024];
        int len=llama_token_to_piece(vocab,tok,piece,sizeof(piece),0,false);
        if(len<0) return "";
        output.append(piece,len);
        if(llama_decode(ctx.get(),llama_batch_get_one(&tok,1))) return "";
    }
    return output;
}
}
#ifdef __ANDROID__
extern "C" JNIEXPORT jbyteArray JNICALL Java_in_lohit_glide_Brain_infer(
        JNIEnv *env, jclass, jstring path, jbyteArray prompt, jint choices, jint serial) {
    try {
        const char *p=env->GetStringUTFChars(path,nullptr);
        if(!p) return nullptr;
        std::string file(p);
        env->ReleaseStringUTFChars(path,p);
        std::string text(env->GetArrayLength(prompt),0);
        env->GetByteArrayRegion(prompt,0,text.size(),reinterpret_cast<jbyte*>(text.data()));
        auto out=answer(file,text,choices,serial);
        auto result=env->NewByteArray(out.size());
        if(result) env->SetByteArrayRegion(result,0,out.size(),reinterpret_cast<const jbyte*>(out.data()));
        return result;
    } catch (...) {return nullptr;}
}
extern "C" JNIEXPORT void JNICALL Java_in_lohit_glide_Brain_cancel(JNIEnv*,jclass,jint serial){
    cancelled.store(serial);
}
extern "C" JNIEXPORT void JNICALL Java_in_lohit_glide_Brain_release(JNIEnv*,jclass){
    model.reset();
}
#else
int main(int argc, char**argv) {
    if (argc != 3) return 1;
    std::string prompt((std::istreambuf_iterator<char>(std::cin)), {});
    auto result=answer(argv[1],prompt,std::stoi(argv[2]),1);
    std::cout<<result<<std::endl;
    model.reset();
    return result.empty()?1:0;
}
#endif
