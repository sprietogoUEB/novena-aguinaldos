param([string]$Root = 'qa/capturas', [string]$Output = 'qa')
Add-Type -AssemblyName System.Drawing
$types = 'configuracion','portada','oracion','meditacion','gozo','estribillo','cierre','musica'
$folders = @(Get-ChildItem $Root -Directory | Sort-Object Name)
$cellX = 245
$cellY = 164
for ($start = 0; $start -lt $folders.Count; $start += 5) {
    $group = @($folders | Select-Object -Skip $start -First 5)
    $bitmap = [Drawing.Bitmap]::new(($cellX * $types.Count), ($cellY * $group.Count))
    $draw = [Drawing.Graphics]::FromImage($bitmap)
    $font = [Drawing.Font]::new('Segoe UI', 10)
    try {
        $draw.Clear([Drawing.Color]::FromArgb(16,41,33))
        $draw.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        for ($row = 0; $row -lt $group.Count; $row++) {
            for ($col = 0; $col -lt $types.Count; $col++) {
                $file = Join-Path $group[$row].FullName ($types[$col] + '.jpg')
                $image = [Drawing.Image]::FromFile($file)
                try {
                    $ratio = [Math]::Min(237 / $image.Width, 136 / $image.Height)
                    $w = [int]($image.Width * $ratio)
                    $h = [int]($image.Height * $ratio)
                    $x = [int]($cellX * $col + ($cellX - $w) / 2)
                    $y = [int]($cellY * $row + ($cellY - $h) / 2 + 7)
                    $draw.DrawImage($image, $x, $y, $w, $h)
                    $label = "$($group[$row].Name) / $($types[$col])"
                    $draw.DrawString($label, $font, [Drawing.Brushes]::Wheat, $cellX * $col + 6, $cellY * $row + 2)
                } finally { $image.Dispose() }
            }
        }
        $name = 'resumen-' + ([int]($start / 5) + 1) + '.jpg'
        $bitmap.Save((Join-Path (Resolve-Path $Output) $name), [Drawing.Imaging.ImageFormat]::Jpeg)
    } finally {
        $draw.Dispose()
        $font.Dispose()
        $bitmap.Dispose()
    }
}

