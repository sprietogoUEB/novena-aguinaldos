param([string]$FFmpeg = 'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe')
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force public/media | Out-Null
foreach ($file in Get-ChildItem material -Recurse -Filter *.mp4) {
    $id = $file.BaseName.Substring(0, 2)
    & $FFmpeg -nostdin -v error -y -i $file.FullName -vf scale=720:1080 -an -c:v libx264 -preset fast -crf 22 -profile:v main -level 4.0 -pix_fmt yuv420p -movflags +faststart "public/media/$id.mp4"
    if ($LASTEXITCODE) { throw "Error al convertir $($file.Name)" }
}
Copy-Item -LiteralPath 'material/Ven-a-nuestras-almas.mp3' -Destination 'public/media/Ven-a-nuestras-almas.mp3'
