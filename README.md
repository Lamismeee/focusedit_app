# FocusEdit — Selective Blur & Sharpen Image Tool

FocusEdit là website xử lý ảnh chạy hoàn toàn trên máy local. Người dùng tải ảnh JPG/PNG, kéo chọn một vùng chữ nhật rồi làm mờ vùng chọn, làm nét vùng chọn hoặc làm mờ phần nền xung quanh. Backend dùng Flask và OpenCV; frontend dùng React, TypeScript và giao diện Liquid Glass.

## 1. Chức năng

- Kéo-thả hoặc chọn ảnh JPG/JPEG/PNG, tối đa 10 MB.
- Chọn ROI (Region of Interest) hình chữ nhật trực tiếp trên ảnh.
- Quy đổi chính xác tọa độ từ ảnh đang hiển thị sang pixel ảnh gốc.
- Gaussian Blur vùng chọn.
- Sharpen vùng chọn bằng phép tích chập kernel.
- Gaussian Blur nền và giữ nguyên vùng chọn.
- Chụp ảnh trực tiếp bằng webcam của máy, thay thế cho việc tải file lên.
- Quay video trực tiếp từ webcam kèm hiệu ứng blur/sharpen đã áp dụng, tải về dạng `.webm`.
- Xem trước Blur, Sharpen hoặc Blur Background theo thời gian thực ngay trên luồng webcam (client-side, canvas) trước khi chụp/quay.
- Tự động nhận diện và theo dõi khuôn mặt (chân dung) bằng mô hình AI chạy ngay trên trình duyệt (TensorFlow.js + BlazeFace): vùng làm mờ/làm nét tự di chuyển theo khuôn mặt, không cần chọn ROI thủ công.
- Xem ảnh kết quả, phóng lớn, tải xuống, reset hoặc bắt đầu với ảnh khác.
- Modal xác nhận, toast trạng thái và xử lý lỗi mạng/API.
- Responsive trên desktop và mobile.

Project không dùng database, tài khoản hay cloud. Ảnh và video được xử lý/lưu cục bộ trong `backend/uploads`, `backend/results` hoặc trực tiếp trên trình duyệt (webcam); mô hình nhận diện khuôn mặt (BlazeFace) chạy hoàn toàn ở phía client, không gửi hình ảnh lên máy chủ ngoài.

## 2. Công nghệ

| Phần | Công nghệ |
|---|---|
| Backend | Python, Flask, Flask-CORS, OpenCV, NumPy, Pillow, Werkzeug |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Axios |
| UI | Component phong cách shadcn/ui, lucide-react, react-image-crop |
| Webcam & AI | `getUserMedia`, Canvas 2D, `MediaRecorder`, TensorFlow.js + `@tensorflow-models/blazeface` (nhận diện khuôn mặt client-side) |
| Lưu trữ | Thư mục local, không có database |

## 3. Cấu trúc thư mục

```text
focusedit/
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   ├── uploads/
│   ├── results/
│   ├── routes/
│   │   └── image_routes.py
│   ├── services/
│   │   └── image_service.py
│   └── utils/
│       └── file_utils.py
├── frontend/
│   ├── .env
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── src/
│       ├── api/imageApi.ts
│       ├── components/
│       │   └── WebcamCaptureModal.tsx
│       ├── pages/HomePage.tsx
│       ├── types/image.ts
│       ├── utils/download.ts
│       ├── App.tsx
│       ├── main.tsx
│       └── index.css
└── README.md
```

## 4. Cách chạy project

### Yêu cầu môi trường

- Python 3.10 trở lên.
- Node.js 18 trở lên và npm.
- Hai cổng `5000` và `5173` đang trống.

### Chạy backend trên Windows

Mở terminal thứ nhất tại thư mục `focusedit`:

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Backend chạy tại `http://localhost:5000`. Kiểm tra nhanh bằng `http://localhost:5000/api/health`.

### Chạy backend trên macOS/Linux

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

### Chạy frontend

Mở terminal thứ hai tại thư mục `focusedit`:

```bash
cd frontend
npm install
npm run dev
```

Mở `http://localhost:5173` trên trình duyệt.

Biến môi trường mặc định trong `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

### Kiểm tra build frontend

```bash
cd frontend
npm run lint
npm run build
```

## 5. Hướng dẫn sử dụng

1. Bấm **Choose Image** hoặc kéo-thả ảnh vào vùng upload — hoặc bấm **Use Webcam** để chụp ảnh trực tiếp từ camera máy.
2. Kéo chuột trên ảnh gốc để tạo vùng chọn hình chữ nhật.
3. Chọn **Blur Selected Area**, **Sharpen Selected Area** hoặc **Blur Background**.
4. Xác nhận thao tác trong modal.
5. Xem kết quả và bấm **Download Result**.

**Reset Image** giữ ảnh đã upload nhưng xóa vùng chọn và kết quả. **Process Another** hoặc **Remove Image** xóa toàn bộ trạng thái hiện tại trên giao diện. Các file đã lưu trên backend không tự động bị xóa khi reset.

### Chụp và làm mờ trực tiếp bằng webcam

Bấm **Use Webcam** ở card Upload image (hoặc **Webcam** khi đã có ảnh) để mở modal camera:

1. Trình duyệt xin quyền truy cập camera; cho phép để bắt đầu xem trước luồng video.
2. Chọn **Effect**: **Off**, **Blur**, **Sharpen** hoặc **Blur Background**.
3. Khi đã chọn một hiệu ứng, chọn tiếp **Apply to**:
   - **Manual selection**: kéo chuột trực tiếp trên khung hình để chọn vùng chữ nhật cần áp dụng hiệu ứng.
   - **Follow face (portrait)**: mô hình BlazeFace (TensorFlow.js) tự nhận diện khuôn mặt và cập nhật liên tục vùng áp dụng theo vị trí khuôn mặt trong khung hình — di chuyển đến đâu, hiệu ứng làm mờ/làm nét theo đến đó, không cần chọn ROI thủ công.
4. Hiệu ứng được áp dụng theo thời gian thực ngay trên canvas (client-side), không cần gọi backend.
5. Bấm **Capture Photo** để chụp đúng khung hình đang hiển thị (bao gồm hiệu ứng đang bật) thành file PNG, tải lên như một ảnh upload bình thường; từ đó có thể chọn ROI và áp dụng lại Blur/Sharpen/Blur Background qua backend như các ảnh khác.
6. Bấm **Start Recording** để quay video từ đúng khung hình đang hiển thị (kèm hiệu ứng); bấm **Stop Recording** để dừng, sau đó bấm **Download Video** để tải file `.webm` về máy.

Effect/target trong modal webcam là xử lý phía client: Blur/Blur Background dùng Canvas 2D (`ctx.filter = 'blur(...)'`), Sharpen dùng phép tích chập kernel thủ công trên `ImageData` (cùng kernel với backend, mục 8.3), còn theo dõi khuôn mặt dùng mô hình BlazeFace chạy bằng TensorFlow.js ngay trên trình duyệt. Toàn bộ xử lý này độc lập với thuật toán Gaussian Blur/Sharpen của backend áp dụng cho ảnh sau khi upload. Quay video dùng `canvas.captureStream()` kết hợp `MediaRecorder`, ghi lại đúng những gì hiển thị trên canvas (không có âm thanh).

## 6. Luồng nghiệp vụ và trạng thái frontend

`HomePage` là nơi quản lý trạng thái trung tâm:

```text
Chưa có ảnh ──upload──> Có ảnh ──chọn ROI──> Có vùng chọn
     ↑                                           │
     └──────────── remove/start new ─────────────┤
                                                 ↓
                                       xác nhận công cụ
                                                 ↓
                                           gọi REST API
                                                 ↓
                                         hiển thị kết quả
```

- `uploadedImage`: filename backend, URL ảnh, tên gốc và dung lượng.
- `selectedRegion`: `x`, `y`, `width`, `height` theo pixel ảnh gốc.
- `processedImage`: URL, filename và tên phép xử lý.
- `isUploading`, `isProcessing`: khóa thao tác trùng và bật loading.
- `activeModal`: xác định modal đang mở.
- `toast`, `error`: phản hồi ngắn và lỗi chi tiết.

Step Guide được tính tự động:

1. Chưa có ảnh: Upload Image.
2. Có ảnh, chưa có ROI: Select Region.
3. Có ROI, chưa có kết quả: Apply Tool.
4. Có kết quả: Download Result.

Khi người dùng thay đổi ROI, kết quả cũ bị xóa để tránh hiển thị ảnh không còn tương ứng với vùng chọn hiện tại.

## 7. Quy đổi tọa độ vùng chọn

Ảnh thường bị co lại để vừa card, nên tọa độ trên màn hình không thể gửi thẳng cho backend. `ImageCropSelector` lấy kích thước ảnh hiển thị và kích thước tự nhiên:

```text
scaleX = naturalWidth / displayedWidth
scaleY = naturalHeight / displayedHeight

realX      = round(displayX      × scaleX)
realY      = round(displayY      × scaleY)
realWidth  = round(displayWidth  × scaleX)
realHeight = round(displayHeight × scaleY)
```

Nhờ vậy backend luôn nhận ROI theo hệ tọa độ ảnh gốc, kể cả khi ảnh được resize responsive.

## 8. Thuật toán xử lý ảnh

### 8.1. Kiểm tra ROI

Với ảnh kích thước `imageWidth × imageHeight`, ROI hợp lệ khi:

```text
x >= 0
y >= 0
width > 0
height > 0
x + width <= imageWidth
y + height <= imageHeight
```

Frontend quy đổi và làm tròn tọa độ; backend vẫn kiểm tra lại vì dữ liệu từ client không được xem là tin cậy.

### 8.2. Làm mờ vùng chọn

1. Sao chép ảnh gốc để không sửa trực tiếp dữ liệu đầu vào.
2. Cắt ROI bằng NumPy slicing: `image[y:y+h, x:x+w]`.
3. Áp dụng `cv2.GaussianBlur(roi, (25, 25), 0)`.
4. Ghi ROI đã mờ lại đúng vị trí và lưu ảnh.

Gaussian Blur lấy trung bình có trọng số theo phân phối Gaussian. Kernel `25 × 25` là số lẻ để có một pixel trung tâm rõ ràng; sigma bằng `0` để OpenCV tự suy ra từ kích thước kernel.

### 8.3. Làm nét vùng chọn

ROI được tích chập với kernel:

```text
[ 0 -1  0 ]
[-1  5 -1 ]
[ 0 -1  0 ]
```

Hệ số trung tâm `5` giữ và nhấn mạnh pixel hiện tại, bốn hệ số `-1` trừ ảnh hưởng của các pixel lân cận. Tổng hệ số bằng `1`, vì vậy độ sáng tổng thể được giữ tương đối ổn định trong khi biên có độ tương phản cao hơn. OpenCV thực hiện bằng `cv2.filter2D`.

### 8.4. Làm mờ nền

1. Gaussian Blur toàn bộ ảnh.
2. Lấy ROI chưa xử lý từ ảnh gốc.
3. Ghi ROI gốc vào ảnh đã mờ.

Kết quả tạo hiệu ứng vùng chọn rõ và phần xung quanh mềm. Đây là phép ghép ROI hình chữ nhật, không phải phân đoạn đối tượng.

## 9. REST API

| Method | Endpoint | Mục đích |
|---|---|---|
| GET | `/api/health` | Kiểm tra backend |
| POST | `/api/images/upload` | Upload ảnh multipart field `image` |
| POST | `/api/images/blur-region` | Làm mờ ROI |
| POST | `/api/images/sharpen-region` | Làm nét ROI |
| POST | `/api/images/blur-background` | Làm mờ nền |
| GET | `/uploads/<filename>` | Đọc ảnh gốc |
| GET | `/results/<filename>` | Đọc ảnh kết quả |

Payload chung cho ba API xử lý:

```json
{
  "filename": "uuid_image.png",
  "x": 100,
  "y": 80,
  "width": 250,
  "height": 180
}
```

Response thành công:

```json
{
  "success": true,
  "resultFilename": "blur_uuid_image.png",
  "resultUrl": "http://localhost:5000/results/blur_uuid_image.png",
  "operation": "Blurred Region"
}
```

Lỗi luôn có cấu trúc:

```json
{
  "success": false,
  "message": "Error message"
}
```

## 10. Logic bảo mật và kiểm tra dữ liệu

- Flask chặn request lớn hơn 10 MB bằng `MAX_CONTENT_LENGTH`.
- Chỉ chấp nhận phần mở rộng `.jpg`, `.jpeg`, `.png`.
- Pillow mở và `verify()` nội dung thật, tránh file giả chỉ đổi phần mở rộng.
- `secure_filename` loại ký tự nguy hiểm; UUID chống trùng tên.
- Mọi filename dùng `Path(filename).name` và từ chối đường dẫn lồng để ngăn directory traversal.
- Backend kiểm tra JSON, kiểu số nguyên, file tồn tại, ảnh đọc được và ROI hợp lệ.
- CORS chỉ cho phép frontend local `http://localhost:5173`.
- Lỗi nội bộ được log ở backend nhưng client chỉ nhận thông báo an toàn.

## 11. Giải thích các hàm backend

### `app.py`

| Hàm | Vai trò |
|---|---|
| `create_app()` | Khởi tạo Flask, cấu hình thư mục, giới hạn file, CORS, blueprint, static routes và error handlers. |
| `uploaded_file(filename)` | Trả ảnh từ thư mục `uploads` bằng `send_from_directory`. |
| `result_file(filename)` | Trả ảnh đã xử lý từ thư mục `results`. |
| `handle_file_too_large()` | Chuyển lỗi vượt 10 MB thành JSON HTTP 413. |
| `handle_not_found()` | Trả JSON HTTP 404 thống nhất. |
| `handle_server_error()` | Trả JSON HTTP 500 mà không lộ stack trace. |

### `utils/file_utils.py`

| Hàm | Vai trò |
|---|---|
| `allowed_file(filename)` | Kiểm tra phần mở rộng thuộc whitelist. |
| `generate_unique_filename(filename)` | Làm sạch tên, giới hạn độ dài stem và thêm UUID. |
| `validate_image_content(file)` | Dùng Pillow xác thực bytes là JPEG/PNG hợp lệ rồi đưa con trỏ stream về đầu. |
| `save_uploaded_file(file)` | Sinh tên và lưu file vào thư mục upload. |
| `get_upload_path(filename)` | Tạo đường dẫn an toàn tới ảnh gốc. |
| `get_result_path(filename)` | Tạo đường dẫn an toàn tới ảnh kết quả. |

### `services/image_service.py`

| Hàm | Vai trò |
|---|---|
| `validate_region(region, image_width, image_height)` | Kiểm tra ROI dương và nằm trọn trong ảnh. |
| `read_image(image_path)` | Decode ảnh BGR bằng OpenCV, báo lỗi nếu không đọc được. |
| `blur_region(image, region)` | Blur Gaussian riêng ROI và trả một ảnh mới. |
| `sharpen_region(image, region)` | Áp dụng sharpening kernel riêng ROI. |
| `blur_background(image, region)` | Blur toàn ảnh rồi phục hồi ROI gốc. |
| `build_result_filename(prefix, source_filename)` | Tạo tên output duy nhất, giữ đúng extension. |
| `save_image(image, result_path)` | Encode/lưu ảnh và phát hiện lỗi ghi file. |

### `routes/image_routes.py`

| Hàm | Vai trò |
|---|---|
| `health_check()` | Trả trạng thái backend. |
| `upload_image()` | Validate multipart image, lưu file và trả URL. |
| `blur_selected_region()` | Chuyển request blur ROI vào pipeline dùng chung. |
| `sharpen_selected_region()` | Chuyển request sharpen ROI vào pipeline dùng chung. |
| `blur_image_background()` | Chuyển request blur background vào pipeline dùng chung. |
| `process_request(prefix, operation, processor)` | Pipeline đọc JSON → kiểm tra file/ROI → gọi thuật toán → lưu → trả URL. |
| `parse_region(payload)` | Đảm bảo bốn tọa độ là số nguyên hữu hạn, không nhận boolean/số thập phân. |
| `error_response(message, status_code)` | Chuẩn hóa mọi response lỗi JSON. |

`process_request` nhận hàm xử lý qua tham số `processor`. Cách tách này tránh lặp lại logic validate, đọc và lưu ảnh cho ba endpoint.

## 12. Giải thích các hàm frontend

### API và tiện ích

| Hàm | Vai trò |
|---|---|
| `uploadImage(file)` | Tạo `FormData` và POST ảnh. |
| `blurRegion(payload)` | Gọi API blur ROI. |
| `sharpenRegion(payload)` | Gọi API sharpen ROI. |
| `blurBackground(payload)` | Gọi API blur background. |
| `getApiErrorMessage(error, fallback)` | Rút message từ lỗi Axios hoặc nhận biết lỗi mất kết nối. |
| `downloadImage(url, filename)` | Fetch ảnh thành Blob, tạo object URL, kích hoạt download và giải phóng URL. |

### `HomePage.tsx`

| Hàm | Vai trò |
|---|---|
| `HomePage()` | Component điều phối toàn bộ state, layout, API, modal và toast. |
| `closeModal()` | Đóng modal hiện tại; dùng `useCallback` để giữ reference ổn định. |
| `handleUpload(file)` | Bật loading, upload, cập nhật ảnh và xóa state cũ. |
| `handleInvalidFile(message)` | Hiển thị lỗi file do frontend phát hiện. |
| `askForTool(tool)` | Kiểm tra điều kiện và mở modal xác nhận đúng công cụ. |
| `processImage(tool)` | Chọn API tương ứng, gọi backend và cập nhật kết quả. |
| `handleDownload()` | Tải ảnh và phát toast tiến trình/thành công/lỗi. |
| `resetResult()` | Giữ ảnh upload, xóa ROI và kết quả. |
| `clearEverything()` | Xóa toàn bộ state phiên chỉnh sửa trên frontend. |
| `clearSelection()` | Xóa ROI và kết quả đang phụ thuộc vào ROI. |

`activeStep` dùng `useMemo` để suy ra bước hiện tại từ ba state chính. `useEffect` tự đóng toast sau 3,6 giây.

### Component ảnh

| Component/hàm | Vai trò |
|---|---|
| `ImageUploaderCard` | Drag-drop, file picker, nút mở webcam, thumbnail và thao tác thay/xóa ảnh. |
| `chooseFile(file)` | Kiểm tra MIME và 10 MB trước khi gọi upload. |
| `handleDrop(event)` | Nhận file từ thao tác kéo-thả. |
| `formatBytes(bytes)` | Hiển thị dung lượng KB/MB dễ đọc. |
| `WebcamCaptureModal` | Modal xin quyền camera, chọn hiệu ứng/vùng áp dụng (thủ công hoặc theo khuôn mặt), chụp ảnh và quay video live trên canvas. |
| `startCamera()` | Gọi `getUserMedia`, gắn stream vào `<video>`, khởi động vòng lặp vẽ khung hình và vòng lặp nhận diện khuôn mặt. |
| `stopCamera()` | Dừng `requestAnimationFrame` và vòng lặp nhận diện, tắt toàn bộ track của stream khi đóng modal. |
| `drawFrame()` | Vẽ khung hình hiện tại lên canvas; nếu có hiệu ứng, gọi `applyEffect` với vùng thủ công hoặc vùng khuôn mặt đang theo dõi. |
| `applyEffect(ctx, video, canvas, effect, region)` | Áp dụng Blur (`ctx.filter`, có clip theo vùng), Blur Background (blur toàn khung rồi vẽ lại vùng gốc) hoặc Sharpen (`sharpenRegion`) lên đúng vùng được chọn. |
| `sharpenRegion(ctx, canvas, region)` | Đọc `ImageData` của vùng, tích chập kernel sharpen (giống mục 8.3) thủ công theo từng pixel rồi ghi lại bằng `putImageData`. |
| `loadFaceModel()` | Dynamic-import TensorFlow.js và `@tensorflow-models/blazeface` (chỉ tải khi người dùng chọn theo dõi khuôn mặt) rồi khởi tạo model. |
| `runFaceDetectionLoop()` | Vòng lặp bất đồng bộ gọi `model.estimateFaces` mỗi ~150 ms, cập nhật vùng khuôn mặt (có đệm biên) hoặc xóa vùng khi không thấy mặt. |
| `pointFromEvent(event)` | Quy đổi tọa độ chuột trên canvas thành phần trăm chiều rộng/cao để lưu ROI thủ công độc lập với kích thước hiển thị. |
| `handleCapture()` | Xuất canvas hiện tại (đã có hiệu ứng đang bật) thành file PNG và trả về qua `onCapture`. |
| `startRecording()` / `stopRecording()` | Dùng `canvas.captureStream(30)` và `MediaRecorder` để quay lại đúng nội dung canvas (đã có hiệu ứng) thành video WebM. |
| `handleDownloadRecording()` | Tạo link tải file WebM đã quay từ Blob URL. |
| `ImageCropSelector` | Bọc `react-image-crop`, hiển thị và quản lý crop. |
| `commitCrop(crop, image)` | Quy đổi crop hiển thị thành pixel ảnh gốc. |
| `OriginalImageCard` | Empty state hoặc ảnh gốc cùng crop selector. |
| `SelectedRegionInfoCard` | Hiển thị `x/y/width/height` và nút Clear. |
| `ProcessedImageCard` | Empty/loading/result state, preview và download. |

### Component điều khiển và giao diện

| Component | Vai trò |
|---|---|
| `ProcessingToolsCard` | Gom ba công cụ và trạng thái disable/loading. |
| `ToolActionCard` | Card nút tái sử dụng cho từng thuật toán. |
| `ResultActionsCard` | Download, reset và bắt đầu ảnh khác. |
| `GlassHeader` | Logo, subtitle và action toàn cục. |
| `StepGuide` | Hiển thị bốn bước cùng trạng thái active/complete. |
| `Modal` | Dialog dùng chung; đóng bằng backdrop, nút X hoặc Escape; khóa scroll body. |
| `Toast` | Thông báo success/error/info. |
| `LoadingOverlay` | Lớp loading glass phủ card. |
| `ErrorAlert` | Hiển thị lỗi chi tiết có role alert. |
| `EmptyState` | Empty state tái sử dụng. |
| `GlassCard`, `GlassButton` | Primitive UI style shadcn/glass dùng chung. |
| `LiquidBackground` | Gradient, blob ánh sáng và noise nền. |
| `Footer` | Thông tin project. |
| `App`, `main` | Mount ứng dụng React và render `HomePage`. |

## 13. Xử lý lỗi

- File sai loại/quá lớn được chặn ngay trên frontend và kiểm tra lại ở backend.
- Nút công cụ bị disable khi thiếu ảnh, thiếu ROI hoặc đang xử lý.
- Axios timeout sau 30 giây và phân biệt lỗi API với lỗi không kết nối backend.
- Backend trả đúng HTTP 400, 404, 413 hoặc 500 tùy tình huống.
- Nếu đổi ROI sau khi xử lý, kết quả cũ bị loại bỏ.
- Download dùng Blob để thuộc tính filename hoạt động ổn định với URL khác cổng.
- Nếu người dùng từ chối quyền camera hoặc máy không có webcam, modal webcam hiển thị thông báo lỗi kèm nút **Retry**, không làm crash trang.

## 14. Lưu ý vận hành

- Phải chạy backend trước hoặc đồng thời với frontend.
- Ảnh upload/result tồn tại đến khi xóa thủ công trong hai thư mục tương ứng.
- Không đưa ảnh nhạy cảm vào project nếu máy được nhiều người dùng chung.
- Muốn dọn dữ liệu, dừng backend rồi xóa các file ảnh trong `backend/uploads` và `backend/results`; giữ file `.gitkeep`.
- Nếu frontend báo không kết nối được backend, kiểm tra cổng 5000, terminal backend và giá trị `VITE_API_URL`.
- Nếu cổng bị chiếm, dừng chương trình đang dùng cổng; project được thiết kế cố định cho `5000` và `5173`.
- Chức năng webcam dùng `navigator.mediaDevices.getUserMedia`, chỉ hoạt động trên ngữ cảnh bảo mật (`localhost` hoặc HTTPS) và trình duyệt hỗ trợ; ảnh/video từ webcam chỉ tồn tại tạm trên client cho tới khi upload (ảnh) hoặc tải xuống thủ công (video).
- Chế độ **Follow face** tải mô hình BlazeFace (TensorFlow.js) qua CDN khi dùng lần đầu trong phiên, nên cần kết nối internet; mô hình được code-split (dynamic import) nên không làm nặng lần tải trang đầu tiên nếu không dùng tính năng này.
- Quay video dùng `canvas.captureStream()` nên chỉ ghi lại đúng nội dung hiển thị trên canvas (không có âm thanh); file tải về ở định dạng `.webm`.

## 15. Kết quả kiểm thử bàn giao

- Python syntax compile: đạt.
- API: health, upload, phục vụ static result, ba thuật toán, ROI sai và file giả: đạt.
- Frontend `npm run build`: đạt.
- Frontend `npm run lint`: đạt, không warning.
- Trình duyệt desktop 1280 px và mobile 390 px: render đúng, không tràn ngang.
- Modal Help, trạng thái disabled và console runtime: đạt, không có lỗi console.
