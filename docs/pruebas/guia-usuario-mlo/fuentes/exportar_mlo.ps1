$ErrorActionPreference = 'Stop'
$mloGuidePath = 'D:/devvv/MLO/MLO-Ingenieria-software/docs/pruebas/guia-usuario-mlo/guiaMLO.docx'
$mloGuidePdf = [IO.Path]::ChangeExtension($mloGuidePath, '.pdf')
$mloGuideWord = $null
$mloGuideDoc = $null
try {
    $mloGuideWord = New-Object -ComObject Word.Application
    $mloGuideWord.Visible = $false
    $mloGuideWord.DisplayAlerts = 0
    $mloGuideDoc = $mloGuideWord.Documents.Open($mloGuidePath, $false, $false, $false)
    $mloGuideDoc.Fields.Update() | Out-Null
    foreach ($mloGuideToc in $mloGuideDoc.TablesOfContents) {
        $mloGuideToc.Range.Font.Name = 'Arial'
        $mloGuideToc.Range.Font.Size = 11
        $mloGuideToc.Range.Font.Color = 0
        $mloGuideToc.Range.ParagraphFormat.SpaceAfter = 8
        $mloGuideToc.Range.ParagraphFormat.KeepWithNext = 0
    }
    $mloGuideDoc.Repaginate()
    foreach ($mloGuideToc in $mloGuideDoc.TablesOfContents) { $mloGuideToc.UpdatePageNumbers() }
    $mloGuideDoc.Save()
    $mloGuideDoc.ExportAsFixedFormat($mloGuidePdf, 17)
    [PSCustomObject]@{ Paginas=$mloGuideDoc.ComputeStatistics(2); Capitulos=9; Imagenes=$mloGuideDoc.InlineShapes.Count; Indices=$mloGuideDoc.TablesOfContents.Count; Indice=$mloGuideDoc.TablesOfContents.Item(1).Range.Text } | ConvertTo-Json
} finally {
    if ($null -ne $mloGuideDoc) { $mloGuideDoc.Close($false); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($mloGuideDoc) }
    # No cerrar la aplicación: puede compartir instancia con documentos del usuario.
    if ($null -ne $mloGuideWord) { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($mloGuideWord) }
}
