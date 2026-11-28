<#
Update the resume and/or photo on the portfolio.

  .\update.ps1 -Resume "C:\path\resume.pdf"
  .\update.ps1 -Photo  "C:\path\photo.jpg"
  .\update.ps1 -Resume "C:\path\resume.pdf" -Photo "C:\path\photo.jpg" -Publish

-Publish     also commits and pushes these files to GitHub.
-AllowPhone  accepts a resume that contains a phone number.
#>
param(
    [string]$Resume,
    [string]$Photo,
    [switch]$Publish,
    [switch]$AllowPhone
)

$ErrorActionPreference = 'Stop'
$resumeTarget = Join-Path $PSScriptRoot 'assets\Minhajul_Abedin_Resume.pdf'
$photoTarget = Join-Path $PSScriptRoot 'assets\img\profile.jpg'

if (-not $Resume -and -not $Photo -and -not $Publish) {
    Get-Help $PSCommandPath
    Write-Host 'Usage: .\update.ps1 [-Resume file.pdf] [-Photo file.jpg] [-Publish]'
    return
}

# Check every input before changing any file.
if ($Resume) {
    $Resume = (Resolve-Path -LiteralPath $Resume).Path
    if ([IO.Path]::GetExtension($Resume) -ne '.pdf') { throw 'The resume must be a PDF. In Word: File, Save As, PDF.' }

    $pdftotext = (Get-Command pdftotext -ErrorAction SilentlyContinue).Source
    if (-not $pdftotext) { $pdftotext = Join-Path $env:ProgramFiles 'Git\mingw64\bin\pdftotext.exe' }
    if (Test-Path -LiteralPath $pdftotext) {
        $text = (& $pdftotext $Resume -) -join "`n"
        if (-not $AllowPhone -and $text -match '(?<!\d)\(?\d{3}\)?[ .\-]{0,2}\d{3}[ .\-]?\d{4}(?!\d)') {
            throw 'This resume seems to contain a phone number, and the site is public. Remove it, or add -AllowPhone.'
        }
    } else {
        Write-Warning 'pdftotext not found. Check yourself that the resume has no phone number.'
    }
}
if ($Photo) { $Photo = (Resolve-Path -LiteralPath $Photo).Path }
if ($Publish -and -not (Test-Path -LiteralPath (Join-Path $PSScriptRoot '.git'))) {
    throw 'This folder is not a Git repository yet. Follow "Publish on GitHub Pages" in README.md first.'
}

# Photo: rotate upright, crop to the site's 468x600 shape, and drop metadata such as GPS location.
if ($Photo) {
    Add-Type -AssemblyName System.Drawing
    $source = [System.Drawing.Image]::FromFile($Photo)
    try {
        if ($source.PropertyIdList -contains 274) {
            switch ($source.GetPropertyItem(274).Value[0]) {
                3 { $source.RotateFlip('Rotate180FlipNone') }
                6 { $source.RotateFlip('Rotate90FlipNone') }
                8 { $source.RotateFlip('Rotate270FlipNone') }
            }
        }
        $ratio = 468 / 600
        $width = $source.Width
        $height = $source.Height
        if ($width / $height -gt $ratio) { $width = [int]($height * $ratio) } else { $height = [int]($width / $ratio) }
        $x = [int](($source.Width - $width) / 2)
        # Keep more of the top so a head is not cut off.
        $y = [int](($source.Height - $height) / 4)

        $result = New-Object System.Drawing.Bitmap 468, 600
        $canvas = [System.Drawing.Graphics]::FromImage($result)
        $canvas.Clear([System.Drawing.Color]::White)
        $canvas.InterpolationMode = 'HighQualityBicubic'
        $to = New-Object System.Drawing.Rectangle 0, 0, 468, 600
        $canvas.DrawImage($source, $to, $x, $y, $width, $height, [System.Drawing.GraphicsUnit]::Pixel)

        $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
        $quality = New-Object System.Drawing.Imaging.EncoderParameters 1
        $quality.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]90)
        $temp = "$photoTarget.tmp"
        $result.Save($temp, $codec, $quality)
        $canvas.Dispose()
        $result.Dispose()
    } finally {
        $source.Dispose()
    }
    Move-Item -LiteralPath $temp -Destination $photoTarget -Force
    Write-Host 'Photo updated.'

    # Redraw the link preview picture so it shows the new photo.
    $edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe" |
        Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
    $card = Join-Path $PSScriptRoot 'social-source.html'
    if ($edge -and (Test-Path -LiteralPath $card)) {
        $browserData = Join-Path $env:TEMP 'portfolio-preview-browser'
        $arguments = '--headless', '--disable-gpu', '--hide-scrollbars', '--window-size=1200,630',
            "--user-data-dir=`"$browserData`"",
            "--screenshot=`"$(Join-Path $PSScriptRoot 'assets\img\social.png')`"",
            "`"$(([Uri]$card).AbsoluteUri)`""
        Start-Process -FilePath $edge -ArgumentList $arguments -Wait
        Write-Host 'Link preview picture updated.'
    } else {
        Write-Warning 'Link preview picture not updated: Microsoft Edge or social-source.html is missing.'
    }
}

if ($Resume) {
    if ($Resume -ne $resumeTarget) { Copy-Item -LiteralPath $Resume -Destination $resumeTarget -Force }
    Write-Host 'Resume updated.'
}

if ($Publish) {
    $files = 'assets/Minhajul_Abedin_Resume.pdf', 'assets/img/profile.jpg', 'assets/img/social.png'
    git -C $PSScriptRoot add -- $files
    git -C $PSScriptRoot diff --cached --quiet -- $files
    if ($LASTEXITCODE -ne 0) {
        git -C $PSScriptRoot commit -m 'Update resume and photo' -- $files
        if ($LASTEXITCODE -ne 0) { throw 'git commit failed.' }
    }
    git -C $PSScriptRoot push
    if ($LASTEXITCODE -ne 0) { throw 'git push failed.' }
    Write-Host 'Published. The site updates in a few minutes.'
}
