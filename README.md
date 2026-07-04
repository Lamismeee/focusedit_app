# FocusEdit — Selective Blur, Sharpen & Mosaic Face Masking Tool

FocusEdit là website xử lý ảnh chạy trên máy local. Người dùng có thể tải ảnh JPG/PNG, chọn vùng quan tâm ROI rồi làm mờ vùng chọn, làm nét vùng chọn hoặc làm mờ phần nền xung quanh. Dự án cũng hỗ trợ webcam: chụp ảnh, quay video, làm mờ/làm nét trực tiếp trên luồng camera, tự theo dõi khuôn mặt và che mặt bằng hiệu ứng **Mosaic / Pixelation** theo thời gian thực.

Backend dùng **Flask + OpenCV** để xử lý ảnh sau khi upload. Frontend dùng **React + TypeScript + Vite + Tailwind CSS**, xử lý webcam bằng **Canvas 2D**, quay video bằng **MediaRecorder**, và nhận diện khuôn mặt bằng **TensorFlow.js + BlazeFace** chạy phía client.

---

## 1. Chức năng

- Kéo-thả hoặc chọn ảnh JPG/JPEG/PNG, tối đa 10 MB.
- Chọn ROI (Region of Interest) hình chữ nhật trực tiếp trên ảnh.
- Quy đổi chính xác tọa độ từ ảnh đang hiển thị sang pixel ảnh gốc.
- Gaussian Blur vùng chọn.
- Sharpen vùng chọn bằng phép tích chập kernel.
- Gaussian Blur nền và giữ nguyên vùng chọn.
- Chụp ảnh trực tiếp bằng webcam của máy.
- Quay video trực tiếp từ webcam và tải về dạng `.webm`.
- Xem trước hiệu ứng theo thời gian thực ngay trên luồng webcam bằng Canvas 2D.
- Hỗ trợ webcam effects:
  - **Blur**: làm mờ vùng chọn hoặc vùng mặt.
  - **Mosaic**: che vùng chọn hoặc khuôn mặt bằng các ô vuông pixelation.
  - **Sharpen**: làm nét vùng chọn hoặc vùng mặt.
  - **Blur Background**: làm mờ nền, giữ rõ vùng chọn hoặc khuôn mặt.
- Hỗ trợ hai cách áp dụng hiệu ứng webcam:
  - **Manual selection**: người dùng tự kéo vùng cần xử lý.
  - **Follow face (portrait)**: hệ thống tự nhận diện và bám theo khuôn mặt.
- Tùy chỉnh vùng che webcam:
  - **Mask shape**: Rectangle hoặc Ellipse.
  - **Mosaic strength**: Low, Medium, High.
  - **Face padding**: Tight, Normal, Wide.
- Capture Photo giữ đúng hiệu ứng đang hiển thị trên canvas.
- Start Recording / Stop Recording ghi lại đúng nội dung canvas đã có hiệu ứng.
- Xem ảnh kết quả, phóng lớn, tải xuống, reset hoặc bắt đầu ảnh khác.
- Modal xác nhận, toast trạng thái và xử lý lỗi mạng/API.
- Responsive trên desktop và mobile.

Project không dùng database, tài khoản hay cloud. Ảnh upload/result được lưu cục bộ trong `backend/uploads` và `backend/results`. Webcam, Mosaic, face tracking và recording được xử lý ở phía trình duyệt; hình ảnh từ webcam không gửi lên máy chủ ngoài.

---

## 2. Công nghệ

| Phần | Công nghệ |
|---|---|
| Backend | Python, Flask, Flask-CORS, OpenCV, NumPy, Pillow, Werkzeug |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Axios |
| UI | Component phong cách shadcn/ui, lucide-react, react-image-crop |
| Webcam | `navigator.mediaDevices.getUserMedia`, Canvas 2D |
| Recording | `canvas.captureStream()`, `MediaRecorder`, WebM |
| Face tracking | TensorFlow.js + `@tensorflow-models/blazeface` |
| Lưu trữ | Thư mục local, không có database |

---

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

---

## 4. Cách chạy project

### 4.1. Yêu cầu môi trường

- Python 3.10 trở lên.
- Node.js 18 trở lên và npm.
- Hai cổng `5000` và `5173` đang trống.
- Trình duyệt hỗ trợ webcam, Canvas 2D và MediaRecorder.
- Để dùng `Follow face`, cần cài dependency frontend `@tensorflow/tfjs` và `@tensorflow-models/blazeface`.

### 4.2. Chạy backend trên Windows

Mở terminal thứ nhất tại thư mục `focusedit`:

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Backend chạy tại:

```text
http://localhost:5000
```

Kiểm tra backend bằng:

```text
http://localhost:5000/api/health
```

Lưu ý: truy cập trực tiếp `/` như `http://localhost:5000/` có thể trả về `Resource not found`, đây là bình thường vì frontend chạy ở cổng `5173`.

### 4.3. Chạy backend trên macOS/Linux

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

### 4.4. Chạy frontend

Mở terminal thứ hai tại thư mục `focusedit`:

```bash
cd frontend
npm install
npm run dev
```

Mở trình duyệt tại:

```text
http://localhost:5173
```

Biến môi trường mặc định trong `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

### 4.5. Kiểm tra build frontend

```bash
cd frontend
npm run lint
npm run build
```

Nếu thiếu package face tracking, cài thêm:

```bash
npm install @tensorflow/tfjs @tensorflow-models/blazeface
```

---

## 5. Hướng dẫn sử dụng

### 5.1. Xử lý ảnh upload

1. Bấm **Choose Image** hoặc kéo-thả ảnh vào vùng upload.
2. Kéo chuột trên ảnh gốc để tạo vùng chọn hình chữ nhật.
3. Chọn một công cụ:
   - **Blur Selected Area**: làm mờ vùng chọn.
   - **Sharpen Selected Area**: làm nét vùng chọn.
   - **Blur Background**: làm mờ nền, giữ vùng chọn rõ.
4. Xác nhận thao tác trong modal.
5. Xem kết quả và bấm **Download Result**.

**Reset Image** giữ ảnh đã upload nhưng xóa vùng chọn và kết quả. **Process Another** hoặc **Remove Image** xóa toàn bộ trạng thái hiện tại trên giao diện. Các file đã lưu trong backend không tự động bị xóa khi reset.

### 5.2. Chụp ảnh và quay video bằng webcam

Bấm **Use Webcam** ở card Upload image để mở modal camera.

1. Trình duyệt xin quyền truy cập camera; chọn **Allow**.
2. Chọn **Effect**:
   - **Off**: không áp dụng hiệu ứng.
   - **Blur**: làm mờ vùng áp dụng.
   - **Mosaic**: pixel hóa vùng áp dụng bằng các ô vuông.
   - **Sharpen**: làm nét vùng áp dụng.
   - **Blur Background**: làm mờ toàn khung, giữ rõ vùng áp dụng.
3. Chọn **Apply to**:
   - **Manual selection**: tự kéo vùng cần xử lý trên khung webcam.
   - **Follow face (portrait)**: hệ thống tự nhận diện và bám theo khuôn mặt.
4. Nếu chọn hiệu ứng khác `Off`, có thể chọn **Mask shape**:
   - **Rectangle**: vùng hiệu ứng là hình chữ nhật.
   - **Ellipse**: vùng hiệu ứng là hình ellipse, phù hợp hơn với khuôn mặt.
5. Nếu chọn **Mosaic**, có thể chỉnh **Mosaic strength**:
   - **Low**: ô nhỏ, che nhẹ.
   - **Medium**: ô vừa, cân bằng giữa che mặt và thẩm mỹ.
   - **High**: ô lớn, che mạnh.
6. Nếu chọn **Follow face**, có thể chỉnh **Face padding**:
   - **Tight**: che sát khuôn mặt.
   - **Normal**: mở rộng vừa phải, hạn chế lộ viền mặt.
   - **Wide**: che rộng hơn, bảo mật hơn nhưng có thể che thêm tóc/nền.
7. Bấm **Capture Photo** để chụp đúng khung hình đang hiển thị thành file PNG.
8. Bấm **Start Recording** để quay video canvas; bấm **Stop Recording**, sau đó bấm **Download Video** để tải file `.webm`.

### 5.3. Gợi ý chế độ che mặt

| Mục tiêu | Thiết lập đề xuất |
|---|---|
| Che mặt tự nhiên | Effect: Blur, Apply to: Follow face, Mask shape: Ellipse |
| Che mặt mạnh giống kiểm duyệt | Effect: Mosaic, Apply to: Follow face, Mask shape: Ellipse, Strength: Medium/High |
| Che vùng bất kỳ | Effect: Mosaic hoặc Blur, Apply to: Manual selection |
| Che chắc chắn, không sợ lộ viền | Face padding: Wide |
| Che gọn, ít ảnh hưởng nền | Face padding: Tight hoặc Normal |

---

## 6. Luồng nghiệp vụ và trạng thái frontend

`HomePage` là nơi quản lý trạng thái trung tâm:

```text
Chưa có ảnh ──upload/webcam──> Có ảnh ──chọn ROI──> Có vùng chọn
     ↑                                                     │
     └──────────── remove/start new ───────────────────────┤
                                                           ↓
                                                 xác nhận công cụ
                                                           ↓
                                                     gọi REST API
                                                           ↓
                                                   hiển thị kết quả
```

Các state chính:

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

---

## 7. Quy đổi tọa độ vùng chọn

Ảnh hiển thị trên giao diện có thể bị co giãn để vừa card. Vì vậy, tọa độ người dùng chọn trên màn hình phải được quy đổi về hệ tọa độ pixel của ảnh gốc.

```text
scaleX = naturalWidth / displayedWidth
scaleY = naturalHeight / displayedHeight

realX      = round(displayX      × scaleX)
realY      = round(displayY      × scaleY)
realWidth  = round(displayWidth  × scaleX)
realHeight = round(displayHeight × scaleY)
```

Nhờ vậy backend luôn nhận ROI theo ảnh gốc, kể cả khi giao diện responsive.

---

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

### 8.2. Làm mờ vùng chọn bằng Gaussian Blur

1. Sao chép ảnh gốc để không sửa trực tiếp dữ liệu đầu vào.
2. Cắt ROI bằng NumPy slicing: `image[y:y+h, x:x+w]`.
3. Áp dụng `cv2.GaussianBlur(...)` lên ROI.
4. Ghi ROI đã mờ lại đúng vị trí và lưu ảnh.

Ví dụ:

```python
result[y:y+h, x:x+w] = cv2.GaussianBlur(roi, (51, 51), 0)
```

Kernel phải có kích thước lẻ, ví dụ `(25, 25)`, `(41, 41)`, `(51, 51)`. Kernel càng lớn thì mức độ mờ càng mạnh, nhưng thời gian xử lý có thể tăng nhẹ.

### 8.3. Làm nét vùng chọn

ROI được tích chập với kernel:

```text
[ 0 -1  0 ]
[-1  5 -1 ]
[ 0 -1  0 ]
```

Hệ số trung tâm `5` giữ và nhấn mạnh pixel hiện tại, bốn hệ số `-1` trừ ảnh hưởng của pixel lân cận. Tổng hệ số bằng `1`, vì vậy độ sáng tổng thể được giữ tương đối ổn định trong khi biên có độ tương phản cao hơn. Backend dùng `cv2.filter2D`; webcam live sharpen xử lý thủ công trên `ImageData`.

### 8.4. Làm mờ nền

1. Gaussian Blur toàn bộ ảnh.
2. Lấy ROI chưa xử lý từ ảnh gốc.
3. Ghi ROI gốc vào ảnh đã mờ.

Kết quả tạo hiệu ứng vùng chọn rõ và phần xung quanh mềm. Đây là phép ghép ROI hình chữ nhật, không phải phân đoạn đối tượng.

### 8.5. Mosaic / Pixelation trên webcam

Mosaic là hiệu ứng che ảnh bằng các ô vuông lớn. Trong webcam, Mosaic được xử lý trực tiếp trên canvas phía client.

Thuật toán:

1. Lấy vùng cần che, có thể là vùng người dùng kéo chọn hoặc vùng khuôn mặt được nhận diện.
2. Cắt vùng đó từ canvas hiện tại.
3. Thu nhỏ vùng đó xuống kích thước nhỏ hơn.
4. Phóng to lại về kích thước ban đầu bằng nearest-neighbor scaling.
5. Vẽ vùng pixel hóa đè lại canvas.
6. Nếu `Mask shape = Ellipse`, hiệu ứng chỉ hiện trong vùng ellipse.

Ý nghĩa các mức Mosaic:

| Mosaic strength | Kích thước ô | Mức che |
|---|---:|---|
| Low | Nhỏ | Nhẹ |
| Medium | Vừa | Cân bằng |
| High | Lớn | Mạnh |

Mosaic khác Gaussian Blur: Blur làm mềm ảnh bằng trung bình có trọng số, còn Mosaic làm giảm chi tiết bằng cách thu nhỏ rồi phóng to ảnh, tạo các khối pixel lớn.

### 8.6. Face tracking bằng BlazeFace

Khi chọn `Apply to: Follow face`, frontend tải mô hình BlazeFace bằng dynamic import:

```text
@tensorflow/tfjs
@tensorflow-models/blazeface
```

Luồng xử lý:

1. Mở webcam bằng `getUserMedia`.
2. Vẽ video lên canvas.
3. BlazeFace dự đoán bounding box khuôn mặt trên frame video.
4. Hệ thống mở rộng bounding box theo `Face padding`.
5. `applyEffect()` áp dụng Blur/Mosaic/Sharpen/Blur Background lên vùng khuôn mặt.
6. Lặp lại sau mỗi khoảng `FACE_DETECT_INTERVAL_MS` để vùng che bám theo mặt.

Model chạy phía client. Ảnh webcam không được gửi lên backend hoặc dịch vụ ngoài để xử lý nhận diện.

---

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

Lưu ý: Mosaic webcam hiện được xử lý ở frontend canvas, chưa phải REST API backend. Nếu muốn Mosaic cho ảnh upload, cần bổ sung endpoint riêng như `/api/images/mosaic-region`.

---

## 10. Logic bảo mật và kiểm tra dữ liệu

- Flask chặn request lớn hơn 10 MB bằng `MAX_CONTENT_LENGTH`.
- Chỉ chấp nhận phần mở rộng `.jpg`, `.jpeg`, `.png`.
- Pillow mở và `verify()` nội dung thật, tránh file giả chỉ đổi phần mở rộng.
- `secure_filename` loại ký tự nguy hiểm; UUID chống trùng tên.
- Mọi filename dùng `Path(filename).name` và từ chối đường dẫn lồng để ngăn directory traversal.
- Backend kiểm tra JSON, kiểu số nguyên, file tồn tại, ảnh đọc được và ROI hợp lệ.
- CORS chỉ cho phép frontend local `http://localhost:5173`.
- Lỗi nội bộ được log ở backend nhưng client chỉ nhận thông báo an toàn.
- Face tracking chạy phía client; không gửi webcam frame lên backend hoặc cloud.

---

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

---

## 12. Giải thích các hàm frontend quan trọng

### API và tiện ích

| Hàm | Vai trò |
|---|---|
| `uploadImage(file)` | Tạo `FormData` và POST ảnh. |
| `blurRegion(payload)` | Gọi API blur ROI. |
| `sharpenRegion(payload)` | Gọi API sharpen ROI. |
| `blurBackground(payload)` | Gọi API blur background. |
| `getApiErrorMessage(error, fallback)` | Rút message từ lỗi Axios hoặc nhận biết lỗi mất kết nối. |
| `downloadImage(url, filename)` | Fetch ảnh thành Blob, tạo object URL, kích hoạt download và giải phóng URL. |

### `WebcamCaptureModal.tsx`

| Hàm / state | Vai trò |
|---|---|
| `effect` | Chọn hiệu ứng: Off, Blur, Mosaic, Sharpen, Blur Background. |
| `target` | Chọn cách áp dụng: Manual selection hoặc Follow face. |
| `maskShape` | Chọn vùng hiệu ứng Rectangle hoặc Ellipse. |
| `mosaicStrength` | Chọn độ mạnh Mosaic: Low, Medium, High. |
| `facePadding` | Chọn vùng che mặt Tight, Normal, Wide. |
| `startCamera()` | Gọi `getUserMedia`, gắn stream vào `<video>`, khởi động vòng lặp vẽ và nhận diện khuôn mặt. |
| `stopCamera()` | Dừng animation frame, detection loop và track camera. |
| `drawFrame()` | Vẽ frame webcam lên canvas và áp dụng hiệu ứng hiện tại. |
| `loadFaceModel()` | Dynamic import TensorFlow.js và BlazeFace khi cần theo dõi mặt. |
| `runFaceDetectionLoop()` | Gọi `estimateFaces`, cập nhật vùng mặt và mở rộng bằng `Face padding`. |
| `applyEffect()` | Điều phối Blur, Mosaic, Sharpen, Blur Background lên vùng đã chọn. |
| `pixelateRegion()` | Tạo hiệu ứng Mosaic bằng cách thu nhỏ rồi phóng to vùng cần che. |
| `sharpenRegion()` | Tích chập kernel sharpen thủ công trên `ImageData`. |
| `addMaskPath()` | Tạo path Rectangle hoặc Ellipse để clip vùng hiệu ứng. |
| `handleCapture()` | Xuất canvas hiện tại thành ảnh PNG. |
| `startRecording()` / `stopRecording()` | Quay canvas thành video WebM bằng `MediaRecorder`. |
| `handleDownloadRecording()` | Tải video WebM đã ghi. |

---

## 13. Xử lý lỗi

- File sai loại/quá lớn được chặn ngay trên frontend và kiểm tra lại ở backend.
- Nút công cụ bị disable khi thiếu ảnh, thiếu ROI hoặc đang xử lý.
- Axios timeout sau 30 giây và phân biệt lỗi API với lỗi không kết nối backend.
- Backend trả đúng HTTP 400, 404, 413 hoặc 500 tùy tình huống.
- Nếu đổi ROI sau khi xử lý, kết quả cũ bị loại bỏ.
- Download dùng Blob để thuộc tính filename hoạt động ổn định với URL khác cổng.
- Nếu người dùng từ chối quyền camera hoặc máy không có webcam, modal webcam hiển thị thông báo lỗi kèm nút **Retry**, không làm crash trang.
- Nếu BlazeFace chưa tải xong, giao diện hiển thị trạng thái **Loading face-tracking model...**.
- Nếu không phát hiện khuôn mặt, giao diện hiển thị **No face detected — center your face in the frame**.

---

## 14. Lưu ý vận hành

- Phải chạy backend trước hoặc đồng thời với frontend.
- Ảnh upload/result tồn tại đến khi xóa thủ công trong hai thư mục tương ứng.
- Muốn dọn dữ liệu, dừng backend rồi xóa file ảnh trong `backend/uploads` và `backend/results`; giữ file `.gitkeep`.
- Nếu frontend báo không kết nối được backend, kiểm tra cổng `5000`, terminal backend và giá trị `VITE_API_URL`.
- Nếu cổng bị chiếm, dừng chương trình đang dùng cổng; project được thiết kế mặc định cho `5000` và `5173`.
- Webcam dùng `navigator.mediaDevices.getUserMedia`, chỉ hoạt động trên `localhost` hoặc HTTPS.
- Follow face dùng BlazeFace và TensorFlow.js ở phía client. Nếu package chưa có, chạy `npm install @tensorflow/tfjs @tensorflow-models/blazeface`.
- Quay video dùng `canvas.captureStream()` nên chỉ ghi lại nội dung canvas, không ghi âm thanh.
- Mosaic webcam hiện là xử lý client-side; nếu muốn Mosaic cho ảnh upload, cần bổ sung backend API riêng.

---

## 15. Kết quả kiểm thử đề xuất

Nên kiểm thử trước khi commit/push:

### Backend

- `GET /api/health`: đạt.
- Upload ảnh JPG/PNG hợp lệ: đạt.
- Upload file sai định dạng hoặc quá 10 MB: bị chặn.
- Blur ROI: ảnh trả về đúng vùng mờ.
- Sharpen ROI: ảnh trả về đúng vùng nét.
- Blur Background: nền mờ, vùng chọn giữ rõ.
- ROI sai tọa độ: backend trả lỗi JSON.

### Frontend

- `npm run build`: đạt.
- `npm run lint`: đạt nếu project cấu hình lint.
- Giao diện desktop 1280px không tràn ngang.
- Giao diện mobile 390px vẫn dùng được.
- Toast, modal xác nhận, loading state hoạt động đúng.

### Webcam

- **Blur + Manual selection**: vùng kéo chọn bị blur.
- **Blur + Follow face**: khuôn mặt bị blur và bám theo mặt.
- **Mosaic + Manual selection**: vùng kéo chọn bị pixel hóa.
- **Mosaic + Follow face**: khuôn mặt bị pixel hóa và bám theo mặt.
- **Mosaic strength Low / Medium / High**: kích thước ô vuông thay đổi rõ.
- **Face padding Tight / Normal / Wide**: vùng che mặt thay đổi rộng/hẹp.
- **Mask shape Rectangle / Ellipse**: hình dạng vùng che thay đổi đúng.
- **Capture Photo** khi đang bật Mosaic: ảnh chụp giữ hiệu ứng Mosaic.
- **Start Recording / Stop Recording / Download Video**: video tải về có hiệu ứng đang hiển thị.
- Từ chối quyền camera: modal không crash, hiển thị lỗi và nút Retry.

---

## 16. Hạn chế hiện tại

- ROI ảnh upload vẫn là hình chữ nhật, chưa hỗ trợ ellipse/polygon cho ảnh tĩnh.
- Mosaic hiện mới áp dụng cho webcam canvas, chưa có API backend `mosaic-region` cho ảnh upload.
- Face tracking tối ưu cho chân dung một người; nếu có nhiều khuôn mặt, hệ thống ưu tiên khuôn mặt đầu tiên từ BlazeFace.
- Face tracking có thể lệch khi ánh sáng yếu, mặt nghiêng nhiều hoặc bị che khuất.
- Video webcam xuất dạng WebM, tùy trình duyệt/hệ điều hành mà trình phát mặc định có thể khác nhau.
- Ảnh upload/result chưa tự động dọn dẹp sau phiên làm việc.

---

## 17. Hướng phát triển

- Thêm API backend `mosaic-region` cho ảnh upload.
- Thêm tự động phát hiện nhiều khuôn mặt và mosaic toàn bộ khuôn mặt trong frame.
- Thêm slider chi tiết thay vì các mức Low/Medium/High.
- Thêm tuỳ chọn màu/khung viền cho vùng che để hỗ trợ demo.
- Thêm Dockerfile để chạy project nhanh trên máy khác.
- Thêm cleanup API để xóa file upload/result cũ.
- Tối ưu Mosaic bằng canvas tạm dùng lại thay vì tạo canvas mới mỗi frame.
- Thêm unit test cho backend và E2E test cho frontend.
