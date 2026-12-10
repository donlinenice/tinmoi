
(() => {
  const cfg = window.APP_CONFIG || {};
  const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR_PROJECT")
    && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");
  const client = configured && window.supabase
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  const $ = (id) => document.getElementById(id);
  const PAGE_SIZE = 8;
  let currentPage = 0, currentCategory = null, currentSearch = "";
  let categories = [];

  const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
  const dateText = (value) => value ? new Date(value).toLocaleDateString("vi-VN") : "";
  const safeImage = (url) => {
    try { const u = new URL(url); return ["https:", "http:"].includes(u.protocol) ? u.href : ""; }
    catch { return ""; }
  };
  const imageHTML = (url, alt, cls="") => {
    const safe = safeImage(url);
    return safe ? `<img class="${cls}" src="${escapeHTML(safe)}" alt="${escapeHTML(alt)}" loading="lazy" onerror="this.style.display='none'">`
      : `<div class="${cls} image-placeholder">TIN MỚI 24H</div>`;
  };
  const articleURL = (id) => `index.html?id=${encodeURIComponent(id)}`;
  const cardHTML = (a, featured=false) => `
    <article class="${featured ? "feature-card" : "news-item"}">
      <a class="${featured ? "feature-image" : "news-thumb"}" href="${articleURL(a.id)}">${imageHTML(a.image_url,a.title)}</a>
      <div class="${featured ? "feature-info" : "news-info"}">
        <a class="category-tag" href="index.html?category=${encodeURIComponent(a.category_id || "")}">${escapeHTML(a.categories?.name || "Tin tức")}</a>
        <h${featured ? "2" : "3"}><a href="${articleURL(a.id)}">${escapeHTML(a.title)}</a></h${featured ? "2" : "3"}>
        ${featured ? `<p>${escapeHTML(a.summary || "")}</p>` : ""}
        <div class="meta">${dateText(a.published_at || a.created_at)}${a.views ? ` · ${Number(a.views).toLocaleString("vi-VN")} lượt xem` : ""}</div>
      </div>
    </article>`;

  async function loadCategories() {
    const { data, error } = await client.from("categories").select("id,name,slug").order("sort_order");
    if (error) throw error;
    categories = data || [];
    $("categoryNav").innerHTML = `<a class="${!currentCategory ? "active" : ""}" href="index.html">Trang chủ</a>` +
      categories.map(c => `<a class="${currentCategory === c.id ? "active" : ""}" href="index.html?category=${encodeURIComponent(c.id)}">${escapeHTML(c.name)}</a>`).join("");
    $("sideCategories").innerHTML = categories.map(c => `<a href="index.html?category=${encodeURIComponent(c.id)}">${escapeHTML(c.name)} <span>›</span></a>`).join("");
  }

  async function loadFeatured() {
    const { data, error } = await client.from("articles").select("id,title,summary,image_url,category_id,published_at,created_at,views,categories(name)")
      .eq("status","published").eq("is_featured",true).order("published_at",{ascending:false}).limit(4);
    if (error) throw error;
    $("featuredGrid").innerHTML = data?.length ? data.map((a,i)=>cardHTML(a,true)).join("") : `<p class="muted">Chưa có bài viết nổi bật.</p>`;
  }

  async function loadNews(reset=false) {
    if (reset) currentPage = 0;
    let query = client.from("articles").select("id,title,summary,image_url,category_id,published_at,created_at,views,categories(name)", {count:"exact"})
      .eq("status","published").order("published_at",{ascending:false,nullsFirst:false})
      .range(currentPage*PAGE_SIZE,(currentPage+1)*PAGE_SIZE-1);
    if (currentCategory) query = query.eq("category_id",currentCategory);
    if (currentSearch) query = query.ilike("title",`%${currentSearch}%`);
    const { data, error, count } = await query;
    if (error) throw error;
    const html = (data || []).map(a=>cardHTML(a)).join("");
    if (currentPage === 0) $("newsList").innerHTML = html || `<p class="muted">Không tìm thấy bài viết phù hợp.</p>`;
    else $("newsList").insertAdjacentHTML("beforeend",html);
    $("resultCount").textContent = count != null ? `${count} bài viết` : "";
    $("loadMore").classList.toggle("hidden",!data || data.length < PAGE_SIZE);
  }

  async function loadPopular() {
    const { data, error } = await client.from("articles").select("id,title,image_url,views")
      .eq("status","published").order("views",{ascending:false}).limit(5);
    if (error) throw error;
    $("popularList").innerHTML = data?.length ? data.map((a,i)=>`<a class="popular-item" href="${articleURL(a.id)}"><b>${i+1}</b><span>${escapeHTML(a.title)}<small>${Number(a.views||0).toLocaleString("vi-VN")} lượt xem</small></span></a>`).join("") : `<p class="muted">Chưa có dữ liệu.</p>`;
  }

  async function loadArticle(id) {
    $("homeView").classList.add("hidden"); $("articleView").classList.remove("hidden");
    const { data:a, error } = await client.from("articles").select("*,categories(name)")
      .eq("id",id).eq("status","published").maybeSingle();
    if (error) throw error;
    if (!a) { $("articleTitle").textContent = "Không tìm thấy bài viết"; return; }
    $("articleCategory").textContent = a.categories?.name || "Tin tức";
    $("articleMeta").textContent = `${a.categories?.name || "Tin tức"} · ${dateText(a.published_at || a.created_at)} · ${Number(a.views||0).toLocaleString("vi-VN")} lượt xem`;
    $("articleTitle").textContent = a.title;
    $("articleSummary").textContent = a.summary || "";
    const img = safeImage(a.image_url);
    if (img) { $("articleImage").src=img; $("articleImage").alt=a.title; $("articleImage").classList.remove("hidden"); }
    else $("articleImage").classList.add("hidden");
    $("articleContent").replaceChildren(...String(a.content || "").split(/\n+/).filter(Boolean).map(p=>{const el=document.createElement("p");el.textContent=p;return el;}));
    $("articleSource").textContent = a.source_name ? `Nguồn: ${a.source_name}` : "";
    if (a.source_url && safeImage(a.source_url)) {
      const link=document.createElement("a"); link.href=safeImage(a.source_url); link.target="_blank"; link.rel="noopener noreferrer"; link.textContent=" Xem nguồn"; $("articleSource").append(link);
    }
    const { data:related } = await client.from("articles").select("id,title,views").eq("status","published").eq("category_id",a.category_id).neq("id",a.id).order("published_at",{ascending:false}).limit(5);
    $("relatedList").innerHTML = related?.length ? related.map(x=>`<a class="popular-item" href="${articleURL(x.id)}"><b>›</b><span>${escapeHTML(x.title)}</span></a>`).join("") : `<p class="muted">Chưa có tin liên quan.</p>`;
    // Tăng lượt xem bằng RPC, không cho trình duyệt tự sửa trực tiếp cột views.
    client.rpc("increment_article_views",{article_id:a.id}).then(()=>{}).catch(()=>{});
    document.title = `${a.title} - Tin Mới 24h`;
  }

  function showNotice(message) { $("notice").textContent=message; $("notice").classList.remove("hidden"); }

  async function init() {
    $("todayText").textContent = new Date().toLocaleDateString("vi-VN",{weekday:"long",day:"2-digit",month:"2-digit",year:"numeric"});
    $("yearText").textContent = new Date().getFullYear();
    if (!client) { showNotice("Bạn cần cấu hình SUPABASE_URL và SUPABASE_ANON_KEY trong js/config.js, sau đó chạy file SQL trong Supabase."); $("featuredGrid").innerHTML=""; $("newsList").innerHTML=""; return; }
    try {
      const params = new URLSearchParams(location.search);
      currentCategory = params.get("category");
      currentSearch = params.get("q") || "";
      $("searchInput").value=currentSearch;
      if (params.has("id")) { await loadCategories(); await loadArticle(params.get("id")); return; }
      await loadCategories();
      if (currentCategory) $("listHeading").textContent = categories.find(c=>c.id===currentCategory)?.name || "Tin theo chuyên mục";
      if (currentSearch) $("listHeading").textContent = `Kết quả tìm kiếm: ${currentSearch}`;
      await Promise.all([loadFeatured(),loadNews(true),loadPopular()]);
    } catch(e) { showNotice(`Không thể tải dữ liệu: ${e.message || e}`); }
  }

  $("searchForm").addEventListener("submit",e=>{e.preventDefault();const q=$("searchInput").value.trim();location.href=q?`index.html?q=${encodeURIComponent(q)}`:"index.html";});
  $("loadMore").addEventListener("click",async()=>{currentPage++;try{await loadNews();}catch(e){showNotice(e.message);}});
  init();
})();
