# Nguyễn Thành Mạnh · Studio

Portfolio tiếng Việt, Anh và Nga. Next.js và TypeScript xuất HTML tĩnh cho `/`, `/vi/`, `/en/` và `/ru/`. Tất cả dữ liệu nghề nghiệp nằm trong `src/data/portfolio.ts`. Website không cần cơ sở dữ liệu.

## Chạy và kiểm tra

- `npm ci` cài các gói theo lockfile. `npm run dev` chạy máy chủ phát triển.
- `npm run lint` kiểm tra mã. `npm run build` xác thực tài nguyên, dựng trang, tối ưu HTML rồi kiểm tra lại thư mục `out/`. `npm start` phục vụ thư mục này.
- `npm run preview` dựng thêm một tệp HTML độc lập bên ngoài kho mã. Đường dẫn xuất hiện khi hoàn tất. Tệp đã nhúng cả ba ngôn ngữ, phông chữ, ảnh, đoạn chuyển cảnh, PDF và bộ xem 3D. Các liên kết tới dự án bên ngoài cần mạng.
- Nhánh `preview/matix-studio` lưu mã nguồn. Nhánh `preview/matix-static` phục vụ bản xuất tĩnh đã kiểm tra trên Vercel, gồm các tài nguyên trong `scripts/assets.json`, bốn trang HTML và `viewer.js` từ `out/`. Chạy `node scripts/audit.mjs <thư-mục-bản-tĩnh>` từ thư mục mã nguồn trước khi xuất bản. Không đưa tệp môi trường vào Git.

## Trải nghiệm

Cảnh văn phòng do Blender Cycles dựng từ hình khối, gồm 160 khung 7680 × 4800 (16:10). Camera xuất phát từ góc lệch 24°, vòng qua ghế và tiến về chính diện laptop. Mỗi khung có bốn tọa độ góc màn hình trong `src/data/camera.ts`. Bộ điều khiển trong `src/studio.js` vẽ khung đã giải mã lên canvas và dùng ma trận phối cảnh để đặt nội dung HTML vào đúng viền màn hình.

Cuộn dọc để điều khiển mô phỏng quá trình build Matix. Bấm laptop hoặc Dự án để tự động chạy đoạn này trong khoảng 2,7 giây. Cuộn tiếp sau khi thấy trang Matix để vào CV. Chọn màn hình để truy cập [website Matix](https://matix.ntmanh.io.vn/). Ảnh `public/matix-site.webp` được chụp từ website Matix ở 3592 × 2104. Để cập nhật ảnh, mở giao diện tối ở 1796 × 1052 với mật độ điểm ảnh 2×, cho phép chuyển động, chờ phông chữ và ảnh tải xong và kiểm tra `.mx-hero-art [data-status="ready"] canvas`. Xuất thêm hai bản rộng 512 và 1248 px cho màn hình nhỏ.

Bản web chọn một trong hai video H.264 2560 × 1600 hoặc 1600 × 1000 theo kích thước màn hình và kết nối. Mỗi tệp lưu đủ 160 vị trí ở 40 fps. Khi bấm Dự án từ đầu trang, trình duyệt phát ở tốc độ 1,5× và đặt nội dung màn hình theo thời điểm giải mã từng khung. Khi tự cuộn, vị trí cuộn quyết định khung hình. Tốc độ hiển thị phụ thuộc vào thiết bị. Video 8K dùng để xem riêng và không tải vào trang.

Dùng mũi tên hoặc vuốt ngang để chuyển dự án. Escape đóng hộp thoại hoặc về đầu trang. Nút tạm dừng kiểm soát hiệu ứng lặp. Khi trình duyệt yêu cầu giảm chuyển động, bật tiết kiệm dữ liệu hoặc không đọc được MP4, trang dùng hai ảnh tĩnh và vẫn cập nhật tiến trình.

Để dựng lại cảnh, dùng Blender 5.2.3, ImageMagick và FFmpeg. Có thể thay `final` bằng `test` để xem ba góc trước khi dựng đủ 160 khung. Chạy lại với cùng thư mục để tiếp tục khi bị gián đoạn. Nếu thay đổi hình học hoặc camera, chọn thư mục mới để tránh dùng lại khung cũ. Sau khi xem bản đầy đủ, chạy lệnh đóng gói rồi cập nhật mã băm của năm tệp studio trong `scripts/assets.json`.

```sh
frames=$(mktemp -d "$HOME/studio-8k.XXXXXX")
blender -b -t 6 --factory-startup --python-exit-code 1 -P scripts/studio.py -- "$frames" final
node scripts/pack-studio.mjs "$frames"
sha256sum public/studio*
```

Nội dung trong `src/components/resume.tsx` hoạt động cả khi tắt JavaScript. Các biểu tượng Lucide được xuất thành SVG nội tuyến. Phông chữ có giấy phép trong `public/fonts/`. Ảnh ứng dụng Matix lấy từ Google Play, Vertex và Adam Store từ demo của các dự án, NTM từ bản studio.

Chọn thẻ treo hoặc nút xem 3D để tải Three.js và mô hình. Có thể kéo, chạm hoặc dùng phím mũi tên để xoay vật thể. Trình xem dừng vẽ khi đứng yên hoặc khuất và giải phóng ngữ cảnh khi đóng. Nếu WebGL gặp lỗi, vẫn có thể đọc nội dung và truy cập liên kết.

## Thông tin liên hệ và tài nguyên

Footer hiển thị thành phố và email công việc. Biến tùy chọn `PORTFOLIO_PUBLIC_PHONE` thêm liên kết gọi nhanh vào footer và mục liên hệ khi dựng trang. Dùng `.env.development.local` để xem riêng khi phát triển. Chỉ cấu hình số được phép công khai trên máy chủ. Số này sẽ đọc được trong HTML, kể cả bản ngoại tuyến. PDF tải về được biên soạn riêng và không chứa ngày sinh, số điện thoại hoặc địa chỉ nhà.

Kiểm tra nội dung và siêu dữ liệu của từng tệp trước khi cập nhật SHA-256 trong `scripts/assets.json` và danh sách `.vercelignore`. Bộ kiểm tra xét tên tệp, mã băm, cấu trúc GLB, EXIF/XMP của WebP, mẫu dữ liệu nhúng và tên tệp trong lịch sử Git khi khả dụng. Vẫn cần duyệt trực quan. Không thêm tài liệu gốc hoặc dữ liệu dựng nhân vật vào kho mã.

Dựng lại vật thể bằng `blender --background --factory-startup -P scripts/devices.py`, sau đó dùng `gltf-transform meshopt public/devices.glb devices-optimized.glb` và thay bản gốc bằng bản nén đã kiểm tra. Phiên bản dùng cho bản này là Blender 5.2.3 và glTF Transform CLI 4.5.1. GLB chỉ chứa thẻ có dây và kẹp, điện thoại, laptop kèm mặt bàn.

## Phạm vi kiểm thử

Đã thử trên Chromium với bảy kích thước từ 320 × 568 đến 1808 × 1052, các mốc 0%, 25%, 50%, 90% và 100%, chuyển qua bốn dự án, hộp thoại, tải PDF, đổi ngôn ngữ, điều hướng bằng cảm ứng mô phỏng, chế độ giảm chuyển động, tắt JavaScript và tắt WebGL. Bản tĩnh tiếng Việt tải khoảng 395 KB trên khung nhìn di động trong lần đo đầu trên máy cục bộ, chưa tính tiêu đề HTTP. Tệp MP4 chỉ tải khi tương tác. Mô hình và bộ xem tải riêng khi mở chế độ 3D. Kết quả phụ thuộc trình duyệt, thiết bị và mạng. Chưa đo trên điện thoại thật.
