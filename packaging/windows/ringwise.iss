; RingWise: the Windows installer, made by Inno Setup from PyInstaller's dist\RingWise\.
;
; The release workflow runs it as: iscc /DAppVersion=1.0.0 packaging\windows\ringwise.iss
; It installs into Program Files (or the user's own folder, if they choose), adds RingWise to
; the Start menu, and has an uninstaller. Saves live in the user's app data folder, so they
; stay when the app is updated or removed. Setup speaks English or Hebrew, chosen by the Windows
; display language (Hebrew.isl comes with Inno Setup 6).

#ifndef AppVersion
  #define AppVersion "1.1.1"
#endif

[Setup]
; The same id in every version, so a new installer updates the installed app in place.
AppId={{4389BBF2-9102-4057-828C-27D7DCDE16D7}
AppName=RingWise
AppVersion={#AppVersion}
AppVerName=RingWise {#AppVersion}
AppPublisher=NM Dev
AppPublisherURL=https://nitzanm23.github.io/ringwise/
AppSupportURL=https://github.com/nitzanm23/ringwise/issues
DefaultDirName={autopf}\RingWise
DefaultGroupName=RingWise
DisableProgramGroupPage=yes
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\..\installers
OutputBaseFilename=RingWise-Windows-Setup
SetupIconFile=..\icons\ringwise.ico
UninstallDisplayIcon={app}\RingWise.exe
LicenseFile=..\..\LICENSE
Compression=lzma2
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "hebrew"; MessagesFile: "compiler:Languages\Hebrew.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\..\dist\RingWise\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\RingWise"; Filename: "{app}\RingWise.exe"
Name: "{autodesktop}\RingWise"; Filename: "{app}\RingWise.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\RingWise.exe"; Description: "{cm:LaunchProgram,RingWise}"; Flags: nowait postinstall skipifsilent
