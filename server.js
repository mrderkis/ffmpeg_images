const { spawn } = require('child_process');
const express = require('express');
const app = express();

const RTSP_URL = 'rtsp://192.168.45.216:8554/main/av';

app.get('/stream', (req, res) => {
    console.log('--- New Client Connected ---');

    res.writeHead(200, {
        'Content-Type': 'multipart/x-mixed-replace; boundary=ffmpeg',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Pragma': 'no-cache'
    });

    const ffmpeg = spawn('ffmpeg', [
        '-rtsp_transport', 'tcp',
        '-fflags', 'nobuffer+discardcorrupt', // Don't wait for a buffer to fill up
        '-flags', 'low_delay',               // Minimize latency
        '-i', RTSP_URL,
        '-vf', 'fps=20',                     // 20 frames per second
        '-c:v', 'mjpeg',
        '-q:v', '5',                         // Quality 1-31
        '-an', 
        '-f', 'mpjpeg',                      // Use the multi-part jpeg format
        '-boundary_tag', 'ffmpeg',           // Match the boundary in the header
        'pipe:1'
    ]);

    ffmpeg.stdout.pipe(res);

    // THIS IS THE KEY: If it's failing, this will tell us why in your PowerShell
    ffmpeg.stderr.on('data', (data) => {
        const output = data.toString();
        // Only log errors or connection messages to keep the console clean
        if (output.includes('Error') || output.includes('Failed') || output.includes('Stream')) {
            console.log(`FFmpeg Log: ${output.trim()}`);
        }
    });

    req.on('close', () => {
        console.log('Client disconnected.');
        ffmpeg.kill();
    });
});

app.listen(8000, '0.0.0.0', () => {
    console.log('Streaming at http://localhost:8000/stream');
});