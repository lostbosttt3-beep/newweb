// Augment the window object to include 'cv' from OpenCV.js
declare global {
    interface Window {
        cv: any;
    }
}

// A utility to order the 4 corner points of the detected contour: tl, tr, br, bl
const orderPoints = (pts: {x: number, y: number}[]) => {
    pts.sort((a, b) => a.y - b.y);
    const [p1, p2, p3, p4] = pts;

    const top = [p1, p2].sort((a, b) => a.x - b.x);
    const bottom = [p3, p4].sort((a, b) => a.x - b.x);

    return [top[0], top[1], bottom[1], bottom[0]]; // tl, tr, br, bl
};

export const scanDocument = (base64Image: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const cv = window.cv;
        if (!cv) {
            console.error("OpenCV.js is not loaded. Returning original image.");
            return resolve(base64Image);
        }

        const image = new Image();
        image.src = base64Image;

        image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject('Could not get canvas context');
            ctx.drawImage(image, 0, 0);

            let src = cv.imread(canvas);
            let processed = new cv.Mat();

            try {
                // Preprocessing for contour detection
                cv.cvtColor(src, processed, cv.COLOR_RGBA2GRAY, 0);
                cv.GaussianBlur(processed, processed, new cv.Size(5, 5), 0, 0, cv.BORDER_DEFAULT);
                cv.Canny(processed, processed, 75, 200);

                // Find contours
                let contours = new cv.MatVector();
                let hierarchy = new cv.Mat();
                cv.findContours(processed, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);

                // Find the largest contour with 4 points
                let largestContour = null;
                let maxArea = -1;

                for (let i = 0; i < contours.size(); ++i) {
                    let cnt = contours.get(i);
                    let area = cv.contourArea(cnt, false);
                    if (area > maxArea) {
                        let peri = cv.arcLength(cnt, true);
                        let approx = new cv.Mat();
                        cv.approxPolyDP(cnt, approx, 0.02 * peri, true);
                        if (approx.rows === 4) {
                            if(largestContour) largestContour.delete();
                            largestContour = approx;
                            maxArea = area;
                        } else {
                            approx.delete();
                        }
                    }
                    cnt.delete();
                }

                if (largestContour) {
                    const points = [];
                    for (let i = 0; i < largestContour.rows; i++) {
                        points.push({ x: largestContour.data32S[i * 2], y: largestContour.data32S[i * 2 + 1] });
                    }
                    
                    const orderedPoints = orderPoints(points);
                    const [tl, tr, br, bl] = orderedPoints;

                    const widthA = Math.hypot(br.x - bl.x, br.y - bl.y);
                    const widthB = Math.hypot(tr.x - tl.x, tr.y - tl.y);
                    const maxWidth = Math.max(widthA, widthB);

                    const heightA = Math.hypot(tr.x - br.x, tr.y - br.y);
                    const heightB = Math.hypot(tl.x - bl.x, tl.y - bl.y);
                    const maxHeight = Math.max(heightA, heightB);

                    let srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y]);
                    let dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, maxWidth, 0, maxWidth, maxHeight, 0, maxHeight]);
                    
                    let M = cv.getPerspectiveTransform(srcTri, dstTri);
                    let dsize = new cv.Size(maxWidth, maxHeight);
                    let warped = new cv.Mat();
                    // Warp the original color image
                    cv.warpPerspective(src, warped, M, dsize, cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar());
                    
                    const resultCanvas = document.createElement('canvas');
                    cv.imshow(resultCanvas, warped); // Display the color warped image
                    
                    resolve(resultCanvas.toDataURL('image/jpeg', 0.95)); // Use JPEG for color images
                    
                    srcTri.delete(); dstTri.delete(); M.delete(); warped.delete(); largestContour.delete();
                } else {
                    console.warn("Could not find document contour. Returning original image.");
                    resolve(base64Image);
                }
                
                contours.delete(); hierarchy.delete();

            } catch(e) {
                console.error("OpenCV processing error:", e);
                resolve(base64Image); // On error, return original image
            } finally {
                src.delete();
                processed.delete();
            }
        };

        image.onerror = (err) => {
            reject(err);
        };
    });
};