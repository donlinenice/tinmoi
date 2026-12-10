(() => {
  const cfg=window.APP_CONFIG||{};
  const ready=cfg.SUPABASE_URL&&!cfg.SUPABASE_URL.includes("YOUR_PROJECT")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");
  const db=ready&&window.supabase?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
  const $=id=>document.getElementById(id);
  let categories=[], articles=[];
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const msg=(id,text,error=false)=>{const el=$(id);el.textContent=text;el.className=`form-message ${error?"error":""}`;};
  function resetForm(){ $("articleForm").reset();$("articleId").value="";$("editorTitle").textContent="Thêm bài viết";msg("editorMessage",""); }
  async function checkSession(){
    if(!db){msg("loginMessage","Hãy cấu hình Supabase trong js/config.js.",true);return;}
    const {data:{session}}=await db.auth.getSession();
    if(session) await showDashboard(); else {$("loginPanel").classList.remove("hidden");$("dashboard").classList.add("hidden");}
  }
  async function showDashboard(){
    const {data:{user}}=await db.auth.getUser();
    if(!user){$("loginPanel").classList.remove("hidden");return;}
    const {data:role,error}=await db.from("user_roles").select("user_id").eq("user_id",user.id).maybeSingle();
    if(error||!role){await db.auth.signOut();msg("loginMessage","Tài khoản chưa được cấp quyền quản trị.",true);$("loginPanel").classList.remove("hidden");return;}
    $("loginPanel").classList.add("hidden");$("dashboard").classList.remove("hidden");
    await loadCategories(); await loadArticles();
  }
  async function loadCategories(){
    const {data,error}=await db.from("categories").select("id,name").order("sort_order");
    if(error)throw error;categories=data||[];
    $("category").innerHTML=categories.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
  }
  async function loadArticles(){
    const {data,error}=await db.from("articles").select("id,title,status,views,summary,content,image_url,category_id,source_name,source_url,is_featured").order("created_at",{ascending:false});
    if(error)throw error;articles=data||[];renderRows();
  }
  function renderRows(){
    const q=$("adminSearch").value.trim().toLowerCase();
    const list=articles.filter(a=>a.title.toLowerCase().includes(q));
    $("adminArticleRows").innerHTML=list.length?list.map(a=>`<tr><td>${esc(a.title)}</td><td><span class="status ${a.status}">${a.status==="published"?"Đã xuất bản":"Bản nháp"}</span></td><td>${Number(a.views||0)}</td><td class="actions"><button data-edit="${a.id}" class="small-btn">Sửa</button><button data-delete="${a.id}" class="small-btn danger-btn">Xóa</button></td></tr>`).join(""):`<tr><td colspan="4">Chưa có bài viết.</td></tr>`;
  }
  $("loginForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!db)return;
    msg("loginMessage","Đang đăng nhập...");
    const {error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
    if(error){msg("loginMessage",error.message,true);return;}
    try{await showDashboard();}catch(err){msg("loginMessage",err.message,true);}
  });
  $("logoutBtn").addEventListener("click",async()=>{await db.auth.signOut();location.reload();});
  $("articleForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const id=$("articleId").value;
    const status=$("status").value;
    const payload={
      title:$("title").value.trim(),summary:$("summary").value.trim(),content:$("content").value.trim(),
      category_id:$("category").value,image_url:$("imageUrl").value.trim()||null,
      source_name:$("sourceName").value.trim()||null,source_url:$("sourceUrl").value.trim()||null,
      is_featured:$("featured").checked,status,
      published_at:status==="published"?new Date().toISOString():null
    };
    if(!payload.category_id){msg("editorMessage","Vui lòng tạo chuyên mục trước.",true);return;}
    const result=id?await db.from("articles").update(payload).eq("id",id):await db.from("articles").insert(payload);
    if(result.error){msg("editorMessage",result.error.message,true);return;}
    msg("editorMessage","Đã lưu bài viết.");resetForm();await loadArticles();
  });
  $("resetBtn").addEventListener("click",resetForm);
  $("adminSearch").addEventListener("input",renderRows);
  $("adminArticleRows").addEventListener("click",async e=>{
    const edit=e.target.dataset.edit,del=e.target.dataset.delete;
    if(edit){
      const a=articles.find(x=>x.id===edit);if(!a)return;
      $("articleId").value=a.id;$("title").value=a.title;$("summary").value=a.summary||"";
      $("content").value=a.content||"";$("category").value=a.category_id;$("imageUrl").value=a.image_url||"";
      $("sourceName").value=a.source_name||"";$("sourceUrl").value=a.source_url||"";
      $("featured").checked=!!a.is_featured;$("status").value=a.status;$("editorTitle").textContent="Sửa bài viết";
      window.scrollTo({top:0,behavior:"smooth"});
    }
    if(del&&confirm("Bạn có chắc muốn xóa bài viết này?")){
      const {error}=await db.from("articles").delete().eq("id",del);
      if(error)msg("editorMessage",error.message,true);else{msg("editorMessage","Đã xóa bài viết.");await loadArticles();}
    }
  });
  checkSession().catch(e=>msg("loginMessage",e.message,true));
})();
