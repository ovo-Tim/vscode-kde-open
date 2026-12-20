# KDE Remote Open

VS Code extension that opens files and folders from a Remote SSH workspace with the local KDE host's default application or Dolphin.

The extension runs in the local UI extension host, converts `vscode-remote://ssh-remote+<alias>/...` URIs to `sftp://` URIs, and dispatches the opener on the host. Inside the Flatpak sandbox it uses `flatpak-spawn --host`, so no SSHFS, extra remote service, or manual copy is required.

```text
Remote SSH Workspace
  -> vscode-remote://ssh-remote+myserver/home/user/file.pdf
  -> Local UI Extension Host (Flatpak sandbox)
  -> sftp://myserver/home/user/file.pdf
  -> flatpak-spawn --host xdg-open <URI>
  -> KDE host / KIO / default application
```

## Requirements

- KDE Plasma host with KIO SFTP support (`kio-extras` / `kio-fuse` depending on distribution).
- VS Code with the Remote - SSH extension.
- For Flatpak VS Code (`com.visualstudio.code`): permission to talk to `org.freedesktop.Flatpak` so `flatpak-spawn --host` works.
- An opener available on the host: `xdg-open` (default) or `kioclient` / `kioclient5` / `kioclient6`.

Verify the Flatpak permission:

```bash
flatpak info --show-permissions com.visualstudio.code
```

If `org.freedesktop.Flatpak` is not listed, grant it explicitly:

```bash
flatpak override --user --talk-name=org.freedesktop.Flatpak com.visualstudio.code
```

This grants the sandbox the ability to execute commands on the host. Only enable it if you accept that.

## Install

Download `kde-remote-open-<version>.vsix` from [Releases](https://github.com/ovo-Tim/vscode-kde-open/releases), then install it in **Local** VS Code:

- UI: Extensions view -> `...` -> **Install from VSIX...**
- CLI:

```bash
code --install-extension kde-remote-open-0.0.1.vsix
```

For Flatpak VS Code without a `code` wrapper:

```bash
flatpak run --command=code com.visualstudio.code \
  --install-extension kde-remote-open-0.0.1.vsix
```

Reload the window. Confirm with **Developer: Show Running Extensions** that the extension runs in the local extension host, not the remote one.

## Usage

- Right-click a file or folder in Explorer (including Remote Explorer) -> **Open Locally with KDE**.
- Command Palette -> **Open Locally with KDE** for the active editor or active tab.
- Keybinding: `Ctrl+Alt+O`.

## Configuration

All settings are application-scoped local settings.

| Setting | Default | Description |
| --- | --- | --- |
| `kdeRemoteOpen.opener` | `xdg-open` | Host opener: `xdg-open`, `kioclient`, `kioclient5`, or `kioclient6`. |
| `kdeRemoteOpen.hostMap` | `{}` | Maps a Remote SSH alias to the SFTP authority used in the URI, e.g. `user@192.168.1.100:2222`. |

By default the SSH alias from the remote authority is used directly as the SFTP host. KIO's support for SSH config options such as `ProxyJump`, `IdentityFile`, and agents depends on the installed KIO version. If KIO cannot resolve an alias, or you need an explicit user or non-default port, configure a mapping:

```json
{
  "kdeRemoteOpen.opener": "xdg-open",
  "kdeRemoteOpen.hostMap": {
    "myserver": "username@192.168.1.100:2222"
  }
}
```

`vscode-remote://ssh-remote+myserver/home/user/a.pdf` then becomes `sftp://username@192.168.1.100:2222/home/user/a.pdf`.

## Limitations

- Supports local `file://` URIs and Remote SSH (`ssh-remote+`) only. WSL, Dev Containers, and other remote providers are rejected with an error message.
- Handles one selected URI at a time; multi-selection is not supported.
- Applications that cannot read remote URLs may receive a temporary local copy from KIO; edits syncing back depends on the application and KDE behavior.
- A successful opener exit means the request was submitted, not that the application opened the file successfully.
- `kioclient` / `kioclient5` / `kioclient6` availability depends on the KDE version.

## Development

No npm dependencies or build step. Package the extension with:

```bash
pnpm dlx @vscode/vsce package --allow-missing-repository
```

## License

No license file is included yet.
