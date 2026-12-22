param([string]$Deck = (Get-ChildItem material/*.pptx | Select-Object -First 1).FullName)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead($Deck)
function Read-Xml($path) {
    $reader = [IO.StreamReader]::new($zip.GetEntry($path).Open())
    try { [xml]$reader.ReadToEnd() } finally { $reader.Dispose() }
}
function Get-Paragraph($p) {
    $builder = [Text.StringBuilder]::new()
    foreach ($child in $p.ChildNodes) {
        if ($child.LocalName -eq 'br') { [void]$builder.Append("`n") }
        if ($child.t -and $child.LocalName -in 'r','fld') { [void]$builder.Append($child.t) }
    }
    $builder.ToString()
}
try {
    foreach ($entry in $zip.Entries | Where-Object FullName -like 'ppt/media/*') {
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, (Join-Path (Resolve-Path public/assets) $entry.Name), $true)
    }
    $deckXml = (Read-Xml 'ppt/presentation.xml').presentation
    $deckRels = (Read-Xml 'ppt/_rels/presentation.xml.rels').Relationships.Relationship
    $slides = foreach ($slideId in $deckXml.sldIdLst.sldId) {
        $relId = $slideId.GetAttribute('id', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships')
        $file = ($deckRels | Where-Object Id -eq $relId).Target
        $number = [int]([IO.Path]::GetFileNameWithoutExtension($file) -replace '\D', '')
        $slide = (Read-Xml "ppt/$file").sld.cSld
        $rels = (Read-Xml "ppt/slides/_rels/slide$number.xml.rels").Relationships.Relationship
        $shapes = foreach ($shape in $slide.spTree.ChildNodes | Where-Object LocalName -in 'sp','grpSp') {
            $f = if ($shape.LocalName -eq 'grpSp') { $shape.grpSpPr.xfrm } else { $shape.spPr.xfrm }
            $fill = $shape.SelectSingleNode(".//*[local-name()='spPr']/*[local-name()='solidFill']/*[local-name()='srgbClr']")
            $blip = $shape.SelectSingleNode(".//*[local-name()='blip']")
            $text = @($shape.txBody.p | Where-Object { $_ } | ForEach-Object { Get-Paragraph $_ })
            $style = $shape.SelectSingleNode(".//*[local-name()='rPr']")
            $asset = if ($blip) { [IO.Path]::GetFileName(($rels | Where-Object Id -eq $blip.embed).Target) }
            [ordered]@{
                x = [int]$f.off.x; y = [int]$f.off.y; w = [int]$f.ext.cx; h = [int]$f.ext.cy
                fill = $fill.val; image = $asset; text = $text
                size = [int]$style.sz; color = $style.solidFill.srgbClr.val
                bold = $style.b -eq 'true'; italic = $style.i -eq 'true'
            }
        }
        [ordered]@{ id = $number; background = $slide.bg.bgPr.solidFill.srgbClr.val; shapes = @($shapes) }
    }
    $json = ConvertTo-Json -InputObject @($slides) -Depth 8
    [IO.File]::WriteAllText((Join-Path (Resolve-Path src) 'deck.json'), $json, [Text.UTF8Encoding]::new($false))
} finally { $zip.Dispose() }
