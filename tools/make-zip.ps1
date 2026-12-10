<#
	Builds the release zip: release/video-gallery-block.zip.

	Only the files a site needs go in. Old zips, dotfiles, src, node_modules
	and docs stay out, so the zip passes Plugin Check. The source code lives
	in the public GitHub repository linked from readme.txt.

	npm run zip does a clean production build and then runs this. Stop
	the npm start watcher first.
#>

$ErrorActionPreference = 'Stop'

# The folder inside the zip must match the wordpress.org slug, or WordPress
# installs it as a second plugin instead of updating the first.
$folderName = 'video-gallery-block'

$pluginDir = Split-Path -Parent $PSScriptRoot
$outDir    = Join-Path $pluginDir 'release'
$zipPath   = Join-Path $outDir "$folderName.zip"

$include = @(
	'index.php',
	'uninstall.php',
	'readme.txt',
	'changelog.txt',
	'includes',
	'public',
	'build',
	'languages'
)

$buildDir = Join-Path $pluginDir 'build'
if ( -not ( Test-Path $buildDir ) ) {
	throw "No build/ folder. Run 'npm run build' first."
}

# npm start writes unminified files and .map files into build/. Stop the
# watcher and run a production build before packaging.
$maps = @( Get-ChildItem -Path $buildDir -Recurse -File -Filter '*.map' -ErrorAction SilentlyContinue )
if ( $maps.Count -gt 0 ) {
	throw ( "build/ has $($maps.Count) .map file(s), so it is output from 'npm start'. " +
		"Stop the watcher, delete build/ and run 'npm run build'." )
}

$stage = Join-Path ( [System.IO.Path]::GetTempPath() ) ( 'vgb-zip-' + [System.Guid]::NewGuid().ToString('N') )
$root  = Join-Path $stage $folderName
New-Item -ItemType Directory -Path $root -Force | Out-Null

try {
	foreach ( $item in $include ) {
		$src = Join-Path $pluginDir $item
		if ( -not ( Test-Path $src ) ) {
			Write-Warning "skipped (not found): $item"
			continue
		}
		Copy-Item -Path $src -Destination $root -Recurse -Force
	}

	Get-ChildItem -Path $root -Recurse -Force -Include '.*', '*.map', '*.zip' |
		Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

	New-Item -ItemType Directory -Path $outDir -Force | Out-Null
	if ( Test-Path $zipPath ) { Remove-Item $zipPath -Force }

	# Entries are added one by one with forward slashes. Compress-Archive on
	# Windows writes backslashes, and WordPress then sees no folder in the zip.
	Add-Type -AssemblyName System.IO.Compression
	Add-Type -AssemblyName System.IO.Compression.FileSystem

	$prefixLen = $stage.TrimEnd( '\' ).Length + 1
	$level     = [System.IO.Compression.CompressionLevel]::Optimal
	$zip       = [System.IO.Compression.ZipFile]::Open( $zipPath, 'Create' )
	try {
		foreach ( $file in Get-ChildItem -Path $stage -Recurse -File -Force ) {
			$entry = $file.FullName.Substring( $prefixLen ).Replace( '\', '/' )
			[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
				$zip, $file.FullName, $entry, $level
			) | Out-Null
		}
	} finally {
		$zip.Dispose()
	}

	$size = [Math]::Round( ( Get-Item $zipPath ).Length / 1MB, 2 )
	Write-Host "Created $zipPath ($size MB)"
} finally {
	Remove-Item -Path $stage -Recurse -Force -ErrorAction SilentlyContinue
}
