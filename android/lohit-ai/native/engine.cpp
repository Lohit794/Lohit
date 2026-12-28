#include "llama.h"
#include <jni.h>
#include <mutex>
#include <memory>
#include <algorithm>
#include <vector>
#include <string>
static std::mutex guard;
static llama_model* model=nullptr;
static std::string current;
static std::once_flag init;
extern "C" JNIEXPORT jint JNICALL Java_app_lohit_ai_Engine_run(JNIEnv* env,jobject obj,jstring filename,jbyteArray input){
 std::lock_guard<std::mutex> lock(guard);
 try{
  std::call_once(init,[]{llama_log_set([](ggml_log_level,const char*,void*){},nullptr);llama_backend_init();});
  auto path=env->GetStringUTFChars(filename,nullptr);
  if(!path)return -1;
  std::string name(path);env->ReleaseStringUTFChars(filename,path);
  if(!model||name!=current){
   if(model)llama_model_free(model);
   model=nullptr;
   auto opt=llama_model_default_params();opt.n_gpu_layers=0;opt.use_mmap=true;
   model=llama_model_load_from_file(name.c_str(),opt);
   if(!model)return -1;current=name;
  }
  auto cls=env->GetObjectClass(obj);
  auto stop=env->GetFieldID(cls,"stopped","Z");
  auto emit=env->GetMethodID(cls,"emit","([B)V");
  if(!stop||!emit)return -4;
  auto done=[&]{return env->ExceptionCheck()||env->GetBooleanField(obj,stop);};
  if(done())return 1;
  auto vocab=llama_model_get_vocab(model);
  int len=env->GetArrayLength(input);
  std::vector<char> in(len);env->GetByteArrayRegion(input,0,len,(jbyte*)in.data());
  std::vector<llama_token> tokens(2048);
  int n=llama_tokenize(vocab,in.data(),len,tokens.data(),2048,true,true);
  if(n<=0||n>1750)return -2;
  auto p=llama_context_default_params();p.n_ctx=2048;p.n_batch=p.n_ubatch=128;p.n_threads=3;p.n_threads_batch=4;
  std::unique_ptr<llama_context,decltype(&llama_free)> ctx(llama_init_from_model(model,p),llama_free);
  if(!ctx)return -1;
  for(int i=0;i<n;i+=128){
   if(done())return 1;
   if(llama_decode(ctx.get(),llama_batch_get_one(tokens.data()+i,std::min(n-i,128))))return -3;
  }
  std::unique_ptr<llama_sampler,decltype(&llama_sampler_free)> chain(llama_sampler_chain_init(llama_sampler_chain_default_params()),llama_sampler_free);
  auto s=chain.get();
  llama_sampler_chain_add(s,llama_sampler_init_penalties(96,1.09f,0,.15f));
  llama_sampler_chain_add(s,llama_sampler_init_top_k(20));
  llama_sampler_chain_add(s,llama_sampler_init_top_p(.82f,1));
  llama_sampler_chain_add(s,llama_sampler_init_temp(.54f));
  llama_sampler_chain_add(s,llama_sampler_init_dist(LLAMA_DEFAULT_SEED));
  for(int k=0;k<288;k++){
   if(done())return 1;
   auto t=llama_sampler_sample(s,ctx.get(),-1);
   if(llama_vocab_is_eog(vocab,t))return 0;
   char raw[1024];int m=llama_token_to_piece(vocab,t,raw,sizeof(raw),0,false);if(m<0)return -4;
   auto part=env->NewByteArray(m);if(!part)return -4;
   env->SetByteArrayRegion(part,0,m,(jbyte*)raw);env->CallVoidMethod(obj,emit,part);env->DeleteLocalRef(part);
   if(llama_decode(ctx.get(),llama_batch_get_one(&t,1)))return -3;
  }
  return 2;
 }catch(...){return -5;}
}
