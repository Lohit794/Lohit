"""Linux sandbox for local voice inference. Do not allow network access."""
import ctypes as c, os, sys, errno, socket
os.environ["ORT_DISABLE_TELEMETRY"]="1"
lib=c.CDLL('libseccomp.so.2')
lib.seccomp_init.argtypes=[c.c_uint32]
lib.seccomp_init.restype=c.c_void_p
lib.seccomp_rule_add.argtypes=[c.c_void_p,c.c_uint32,c.c_int,c.c_uint]
lib.seccomp_load.argtypes=[c.c_void_p]
lib.seccomp_release.argtypes=[c.c_void_p]
lib.seccomp_syscall_resolve_name.argtypes=[c.c_char_p]
ctx=lib.seccomp_init(0x7fff0000)
if not ctx:raise RuntimeError("No sandbox")
for call in [b"connect", b"sendto", b"sendmsg", b"sendmmsg", b"socket", b"accept", b"accept4", b"listen", b"io_uring_setup"]:
    nr=lib.seccomp_syscall_resolve_name(call)
    if nr>=0 and lib.seccomp_rule_add(ctx,0x50000|errno.EPERM,nr,0):raise RuntimeError("No network sandbox")
if lib.seccomp_load(ctx):raise RuntimeError("Could not enforce offline mode")
lib.seccomp_release(ctx)
try:socket.socket(socket.AF_INET,socket.SOCK_STREAM)
except PermissionError:pass
else:raise RuntimeError("Offline mode failed")
os.execvp(sys.argv[1],sys.argv[1:])
