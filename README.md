# Tin Mới 24h - HTML/CSS/JavaScript + Supabase

Website tin tức tĩnh, có trang chủ, chuyên mục, tìm kiếm, bài chi tiết, tin nổi bật, tin phổ biến và trang quản trị.

## 1. Cấu trúc

```text
tintuc-supabase/
├── index.html
├── admin.html
├── README.md
├── .nojekyll
├── css/
│   └── style.css
├── js/
│   ├── config.js
│   ├── app.js
│   └── admin.js
└── sql/
    └── schema.sql
```

## 2. Tạo Supabase

1. Vào https://supabase.com/ và tạo project.
2. Mở SQL Editor, dán toàn bộ nội dung `sql/schema.sql`, nhấn Run.
3. Vào Project Settings > API (hoặc Data API), lấy Project URL và publishable key. Dự án cũ có thể hiển thị anon key.
4. Mở `js/config.js`, thay hai giá trị mẫu:
   - `SUPABASE_URL`: Project URL.
   - `SUPABASE_ANON_KEY`: publishable/anon key.
5. Không bao giờ đưa `service_role` key vào HTML/JavaScript hoặc GitHub.

## 3. Tạo tài khoản quản trị

1. Trong Supabase, vào Authentication > Users.
2. Tạo user quản trị bằng email và mật khẩu của bạn.
3. Sao chép UUID của user vừa tạo.
4. Mở SQL Editor và chạy (thay UUID):
   ```sql
   insert into public.user_roles(user_id, role)
   values ('UUID_USER_CUA_BAN', 'admin');
   ```
5. Mở `admin.html`, đăng nhập bằng tài khoản đó.
6. Nếu chưa được cấp quyền, kiểm tra UUID và bảng `user_roles`.

Không có chức năng tự đăng ký công khai. Chỉ cấp role admin cho người thực sự được phép quản trị.

## 4. Chạy thử trên máy

Có thể mở `index.html` để xem giao diện, nhưng nên chạy qua local web server để tránh hạn chế trình duyệt. Nếu có VS Code, cài Live Server, nhấn chuột phải `index.html` > Open with Live Server.

## 5. Đẩy lên GitHub và bật GitHub Pages

1. Tạo repository mới trên GitHub, ví dụ `tin-moi-24h`.
2. Upload toàn bộ file/thư mục trong dự án lên repository (giữ `index.html` ở thư mục gốc).
3. Vào Settings > Pages.
4. Ở Build and deployment, chọn Deploy from a branch.
5. Chọn branch `main`, folder `/ (root)`, nhấn Save.
6. Đợi GitHub Pages triển khai; địa chỉ thường là `https://TEN-GITHUB.github.io/tin-moi-24h/`.

Sau mỗi lần cập nhật code, commit/push lên branch đã chọn để website cập nhật.

## 6. Thêm nội dung

Đăng nhập tại `/admin.html`, nhập tiêu đề, mô tả, chuyên mục, URL ảnh, nội dung, nguồn tin và chọn trạng thái:
- `Bản nháp`: chỉ quản trị viên xem.
- `Xuất bản`: khách truy cập nhìn thấy.

Đường dẫn ảnh cần là URL công khai dùng HTTPS. Phiên bản này lưu nội dung bài viết dạng văn bản; mỗi đoạn cách nhau một dòng.

## 7. Lưu ý bảo mật và vận hành

- Website công khai chỉ dùng publishable/anon key; an toàn dựa trên Row Level Security (RLS).
- Không dùng service_role key ở phía trình duyệt.
- Chỉ cấp quyền admin qua bảng `user_roles`.
- GitHub Pages là hosting tĩnh; dữ liệu động được đọc/ghi trực tiếp qua Supabase.
- SQL đã bật RLS cho các bảng. Không tắt RLS để sửa lỗi truy cập.
- Đây là bản nền tảng. Trước khi vận hành lớn nên bổ sung kiểm duyệt nội dung, phân trang nâng cao, SEO metadata riêng từng bài, sitemap, tối ưu ảnh, sao lưu và giới hạn tần suất tăng lượt xem.
