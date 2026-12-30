/* eslint-disable @typescript-eslint/no-require-imports -- The standalone Next.js entry point uses CommonJS. */
process.env.NODE_ENV='production';
process.env.HOSTNAME='127.0.0.1';
process.env.NEXT_PUBLIC_SITE_URL='https://doodlands.ir';
const net=require('net'),listen=net.Server.prototype.listen;
process.umask(0o077);
net.Server.prototype.listen=function(...a){
 if(typeof a[0]==='number'||a[0]?.port){
 net.Server.prototype.listen=listen;
 return listen.call(this,__dirname+'/site.sock',...a.filter(x=>typeof x==='function'));
 }
 return listen.apply(this,a);
};
require('./server.js');
