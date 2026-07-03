from pathlib import Path
from uuid import uuid4

import cv2
import numpy as np


Region = tuple[int, int, int, int]


def validate_region(region: Region, image_width: int, image_height: int) -> bool:
    """Check that a positive rectangular ROI is fully inside the image."""
    x, y, width, height = region
    return (
        x >= 0
        and y >= 0
        and width > 0
        and height > 0
        and x + width <= image_width
        and y + height <= image_height
    )


def read_image(image_path: Path) -> np.ndarray:
    """Decode an image or raise a clear error when it cannot be read."""
    image = cv2.imread(str(image_path), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Unable to read image")
    return image


def blur_region(image: np.ndarray, region: Region) -> np.ndarray:
    """Apply a 25x25 Gaussian blur only to the selected ROI."""
    x, y, width, height = region
    result = image.copy()
    roi = image[y : y + height, x : x + width]
    result[y : y + height, x : x + width] = cv2.GaussianBlur(roi, (25, 25), 0)
    return result


def sharpen_region(image: np.ndarray, region: Region) -> np.ndarray:
    """Convolve the selected ROI with a standard sharpening kernel."""
    x, y, width, height = region
    result = image.copy()
    roi = image[y : y + height, x : x + width]
    kernel = np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]], dtype=np.float32)
    result[y : y + height, x : x + width] = cv2.filter2D(roi, -1, kernel)
    return result


def blur_background(image: np.ndarray, region: Region) -> np.ndarray:
    """Blur the full image, then restore the original selected ROI."""
    x, y, width, height = region
    result = cv2.GaussianBlur(image, (25, 25), 0)
    result[y : y + height, x : x + width] = image[y : y + height, x : x + width]
    return result


def build_result_filename(prefix: str, source_filename: str) -> str:
    """Build a collision-resistant output name while preserving file format."""
    source = Path(source_filename)
    extension = source.suffix.lower()
    return f"{prefix}_{uuid4().hex}_{source.stem}{extension}"


def save_image(image: np.ndarray, result_path: Path) -> None:
    """Encode an OpenCV image and fail if it could not be written."""
    if not cv2.imwrite(str(result_path), image):
        raise OSError("Unable to save processed image")
