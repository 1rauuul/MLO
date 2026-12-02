$ErrorActionPreference = 'Stop'
$samplePath = 'D:/devvv/MLO/MLO-Ingenieria-software/docs/pruebas/sample-pruebas-cms-mlo-2026-12-01/Entrega_sample_CMS_MLO.docx'
$sampleWord = $null
$sampleDoc = $null
try {
    $sampleWord = New-Object -ComObject Word.Application
    $sampleWord.Visible = $false
    $sampleWord.DisplayAlerts = 0
    $sampleDoc = $sampleWord.Documents.Open($samplePath, $false, $false, $false)
    $sampleDoc.Fields.Update() | Out-Null
    $sampleDoc.Repaginate()
    $sampleDoc.Save()
    $sampleDoc.ExportAsFixedFormat([IO.Path]::ChangeExtension($samplePath,'.pdf'),17)
    [PSCustomObject]@{ Paginas=$sampleDoc.ComputeStatistics(2); Documento=$samplePath } | ConvertTo-Json
} finally {
    if ($null -ne $sampleDoc) { $sampleDoc.Close($false); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($sampleDoc) }
    if ($null -ne $sampleWord) { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($sampleWord) }
}
