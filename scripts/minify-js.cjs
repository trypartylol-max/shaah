// Production-only minification of source/app.js. Conservative on purpose:
// top-level names, function names and class names stay as written, because
// other hand-edited scripts and the inline UI dispatcher reach them by name.
// No compress pass (it rewrote the migration guard) and quotes are kept,
// so qa/supabase/guard.cjs still finds SUPABASE_URL, SUPABASE_KEY and the
// migration guard literally in the built asset.
const fs=require('node:fs');
const {minify}=require('terser');
const [input,output]=process.argv.slice(2);
minify(fs.readFileSync(input,'utf8'),{
  ecma:2020,toplevel:false,keep_fnames:true,keep_classnames:true,
  compress:false,mangle:{toplevel:false},
  format:{comments:false,quote_style:3}
}).then(r=>{fs.writeFileSync(output,r.code);}).catch(e=>{console.error(e);process.exit(1);});
