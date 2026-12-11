Add-Type -AssemblyName System.Drawing

function Probe([string]$path, [string]$label) {
  $bmp = New-Object System.Drawing.Bitmap($path)
  $dark = 0; $light = 0; $blue = 0; $other = 0
  for ($y = 0; $y -lt $bmp.Height; $y += 4) {
    for ($x = 0; $x -lt $bmp.Width; $x += 4) {
      $p = $bmp.GetPixel($x, $y)
      if ($p.A -lt 200) { continue }
      $mx = [Math]::Max($p.R, [Math]::Max($p.G, $p.B))
      $mn = [Math]::Min($p.R, [Math]::Min($p.G, $p.B))
      $sat = $mx - $mn
      if ($sat -gt 60) { $blue++ }
      elseif ($mx -lt 110) { $dark++ }
      elseif ($mn -gt 190) { $light++ }
      else { $other++ }
    }
  }
  Write-Output "$label : blue=$blue dark=$dark light=$light other=$other"
  $bmp.Dispose()
}

Probe "$PSScriptRoot\..\public\images\logo-chiflow-default.png"    "default   "
Probe "$PSScriptRoot\..\public\images\logo-chiflow-horizontal.png" "horizontal"
Probe "$PSScriptRoot\..\public\images\logo-chiflow-vertical.png"   "vertical  "
