# Introduction
Are you annoyed by the amount of junk entries in the Spotify album grid?
- Digital singles that are nothing more than a single track from the main album.
- Multiple versions of the same album where one clearly supersedes the other.
- Cash grab compilations with no added value.
- Excessive amount of live albums.

Now with this extension you can hide them from the **grid view**.
- Right click an album and choose Hide Album to hide it.
- Artists with hidden albums feature a "Show/Hide hidden" button next to the filter/sort/view-as
  options.
- Right click on a hidden album to choose "Unhide album". Hidden albums are identified by a red
  outline when shown.

The hide lists are local. If you want to transfer them or back them up, you can export/import them
by clicking your profile picture and using the *Hide Albums* menu items.

# Limitations
Only works in **grid view**. You're on your own with **list view**.

# Installation
1. Install [Spicetify](https://spicetify.app/docs/getting-started) if you haven't already.
2. Copy `hideAlbums.js` into the Spicetify `Extensions` folder:
   - Windows: `%appdata%\spicetify\Extensions`
   - Linux and macOS: `~/.config/spicetify/Extensions`

   If you're not sure where it is, `spicetify config-dir` opens the Spicetify folder.
3. Enable the extension and apply:
   ```shell
   spicetify config extensions hideAlbums.js
   spicetify apply
   ```
4. Restart Spotify if it was running.

To uninstall, disable the extension and apply again:
```shell
spicetify config extensions hideAlbums.js-
spicetify apply
```