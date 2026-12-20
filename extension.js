const vscode = require('vscode');
const { execFile } = require('node:child_process');
const { existsSync } = require('node:fs');

function toTarget(uri, hostMap) {
    if (uri.scheme === 'file') return uri.toString();

    const prefix = 'ssh-remote+';
    if (uri.scheme !== 'vscode-remote' ||
        !uri.authority.startsWith(prefix)) {
        throw new Error(`Unsupported URI: ${uri.scheme}`);
    }

    const alias = uri.authority.slice(prefix.length);
    const authority = Object.prototype.hasOwnProperty.call(hostMap, alias)
        ? hostMap[alias] : alias;

    // Reject malformed authorities; preserve spaces and Unicode in paths
    // through VS Code's URI encoder, rather than concatenating raw paths.
    if (!authority || /[\s/\\?#%]/.test(authority)) {
        throw new Error('Invalid SFTP authority; configure hostMap.');
    }
    return vscode.Uri.from({
        scheme: 'sftp', authority, path: uri.path
    }).toString();
}

function activate(context) {
    context.subscriptions.push(vscode.commands.registerCommand(
        'kdeRemoteOpen.open', (uri) => {
            try {
                uri ??= vscode.window.activeTextEditor?.document.uri;
                uri ??= vscode.window.tabGroups.activeTabGroup.activeTab?.input?.uri;
                if (!uri) throw new Error('No file or folder selected.');

                const config = vscode.workspace.getConfiguration('kdeRemoteOpen');
                const target = toTarget(uri, config.get('hostMap', {}));
                const opener = config.get('opener', 'xdg-open');
                if (!['xdg-open', 'kioclient', 'kioclient5', 'kioclient6'].includes(opener)) {
                    throw new Error('Unsupported opener.');
                }
                const args = opener === 'xdg-open' ? [target] : ['exec', target];
                const flatpak = !!process.env.FLATPAK_ID || existsSync('/.flatpak-info');
                execFile(flatpak ? 'flatpak-spawn' : opener,
                    flatpak ? ['--host', opener, ...args] : args,
                    (error) => {
                        if (error) vscode.window.showErrorMessage(
                            `KDE open failed: ${error.message}`);
                    });
            } catch (error) {
                vscode.window.showErrorMessage(`KDE open failed: ${error.message}`);
            }
        }
    ));
}

module.exports = { activate, toTarget };
