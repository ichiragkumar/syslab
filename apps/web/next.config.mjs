import path from 'node:path'
export default {
 devIndicators:false,
 turbopack:{root:path.resolve(import.meta.dirname,'../..')},
 async rewrites(){return [{source:'/v1/:path*',destination:'http://127.0.0.1:4000/v1/:path*'}]}
}
