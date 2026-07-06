## Cách chạy project

### Yêu cầu môi trường

- Python 3.10 trở lên.
- Node.js 18 trở lên và npm.
- Hai cổng `5000` và `5173` đang trống.
- Trình duyệt hỗ trợ webcam, Canvas 2D và MediaRecorder.
- Để dùng `Follow face`, cần cài dependency frontend `@tensorflow/tfjs` và `@tensorflow-models/blazeface`.

### Chạy backend trên Windows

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

Mở trình duyệt tại:

```text
http://localhost:5173
```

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

Nếu thiếu package face tracking, cài thêm:

```bash
npm install @tensorflow/tfjs @tensorflow-models/blazeface
```

---