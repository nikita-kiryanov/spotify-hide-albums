(function hideAlbums() {
    // { artistName: { albums: { albumUri: albumName } } }
    const HIDDEN_ALBUMS_KEY = 'hideAlbums_hiddenAlbums';
    const hideSheet = new CSSStyleSheet();
    const highlightSheet = new CSSStyleSheet();
    let navigationObserver = null;
    let discographyArtistId;

    // Wait for Spicetify to be ready
    if (!Spicetify.Player || !Spicetify.Platform?.History || !Spicetify.LocalStorage
        || !Spicetify.ContextMenu || !Spicetify.Menu || !Spicetify.GraphQL?.Request
        || !Spicetify.Locale) {
        setTimeout(hideAlbums, 100);
        return;
    }

    function updateHiddenAlbumCards() {
        const hiddenAlbums = JSON.parse(Spicetify.LocalStorage.get(HIDDEN_ALBUMS_KEY) ?? "{}");
        const albumUris = Object.values(hiddenAlbums).flatMap(artist => Object.keys(artist.albums));
        const selectors = albumUris.map(uri => uri.split(":")[2]).map(
            id => `.main-card-cardContainer:has(a[href^="/album/${id}"])`
        );
        hideSheet.replaceSync(
            selectors.map(selector => `${selector} { display: none !important; }`).join("\n")
        );
        highlightSheet.replaceSync(
            selectors.map(selector => `${selector} { outline: 2px solid red !important; }`)
                .join("\n")
        );
        updateToggle();
    }

    function isAlbumWithHiddenState(uri, hidden) {
        if (uri.split(":")[1] !== Spicetify.URI.Type.ALBUM) {
            return false;
        }

        const hiddenAlbums = JSON.parse(Spicetify.LocalStorage.get(HIDDEN_ALBUMS_KEY) ?? "{}");
        return Object.values(hiddenAlbums).some(artist => uri in artist.albums) === hidden;
    }

    async function fetchAlbum(uri) {
        const { data } = await Spicetify.GraphQL.Request(Spicetify.GraphQL.Definitions.getAlbum, {
            uri, locale: Spicetify.Locale.getLocale(), offset: 0, limit: 1
        });
        return data.albumUnion;
    }

    async function addHiddenAlbum(uri) {
        const album = await fetchAlbum(uri);

        const hiddenAlbums = JSON.parse(Spicetify.LocalStorage.get(HIDDEN_ALBUMS_KEY) ?? "{}");
        for (const artist of album.artists.items) {
            const artistName = artist.profile.name;
            hiddenAlbums[artistName] ??= { albums: {} };
            hiddenAlbums[artistName].albums[uri] = album.name;
        }
        Spicetify.LocalStorage.set(HIDDEN_ALBUMS_KEY, JSON.stringify(hiddenAlbums));
        updateHiddenAlbumCards();
    }

    function removeHiddenAlbum(uri) {
        const hiddenAlbums = JSON.parse(Spicetify.LocalStorage.get(HIDDEN_ALBUMS_KEY) ?? "{}");
        for (const [artistName, artist] of Object.entries(hiddenAlbums)) {
            delete artist.albums[uri];
            if (Object.keys(artist.albums).length === 0) {
                delete hiddenAlbums[artistName];
            }
        }
        Spicetify.LocalStorage.set(HIDDEN_ALBUMS_KEY, JSON.stringify(hiddenAlbums));
        updateHiddenAlbumCards();
    }

    function exportHiddenAlbums() {
        const hiddenAlbums = JSON.parse(Spicetify.LocalStorage.get(HIDDEN_ALBUMS_KEY) ?? "{}");
        const file = new Blob(
            [JSON.stringify(hiddenAlbums, null, 4)], { type: "application/json" }
        );
        const link = document.createElement("a");
        link.href = URL.createObjectURL(file);
        link.download = "hidden-albums.json";
        link.click();
        URL.revokeObjectURL(link.href);
    }

    function importHiddenAlbums() {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".json";
        input.onchange = async () => {
            const hiddenAlbums = JSON.parse(await input.files[0].text());
            Spicetify.LocalStorage.set(HIDDEN_ALBUMS_KEY, JSON.stringify(hiddenAlbums));
            updateHiddenAlbumCards();
        };
        input.click();
    }

    function updateToggle() {
        const topBar = document.querySelector(".artist-artistDiscography-topBar");
        const toggle = topBar?.querySelector(".hideAlbums-toggle");
        if (!toggle) {
            return;
        }

        const artistName = topBar.querySelector('a[href^="/artist/"]').textContent;

        const hiddenAlbums = JSON.parse(Spicetify.LocalStorage.get(HIDDEN_ALBUMS_KEY) ?? "{}");
        const hasHiddenAlbums = Object.keys(hiddenAlbums[artistName]?.albums ?? {}).length > 0;

        toggle.style.display = hasHiddenAlbums ? "" : "none";
        toggle.textContent = !hideSheet.disabled ? "Show hidden" : "Hide hidden";
    }

    function addDiscographyToggle() {
        const topBar = document.querySelector(".artist-artistDiscography-topBar");
        if (!topBar || topBar.querySelector(".hideAlbums-toggle")) {
            return;
        }

        const b = [...topBar.querySelectorAll('button')];
        const buttonDesign = b.at(-1).classList;

        const toggle = document.createElement("button");
        toggle.classList.add(...buttonDesign, "hideAlbums-toggle");
        toggle.onclick = () => {
            hideSheet.disabled = !hideSheet.disabled;
            highlightSheet.disabled = !hideSheet.disabled;
            updateToggle();
        };
        topBar.append(toggle);
        updateToggle();
    }

    console.log("Hide Albums loaded!");
    highlightSheet.disabled = true;
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, hideSheet, highlightSheet];

    updateHiddenAlbumCards();

    new Spicetify.ContextMenu.Item(
        "Hide album", ([uri]) => addHiddenAlbum(uri),
        ([uri]) => isAlbumWithHiddenState(uri, false), 'x', false
    ).register();

    new Spicetify.ContextMenu.Item(
        "Unhide album", ([uri]) => removeHiddenAlbum(uri),
        ([uri]) => isAlbumWithHiddenState(uri, true), 'check', false
    ).register();

    new Spicetify.Menu.SubMenu("Hide Albums", [
        new Spicetify.Menu.Item("Export hidden albums", false, exportHiddenAlbums),
        new Spicetify.Menu.Item("Import hidden albums", false, importHiddenAlbums),
    ]).register();

    function onNavigate({ pathname }) {
        navigationObserver?.disconnect();
        navigationObserver = null;

        // Switching between a discography's filters keeps hidden albums shown; leaving it doesn't.
        const artistId = pathname.match(/^\/artist\/([^/]+)\/discography/)?.[1];
        if (artistId !== discographyArtistId) {
            hideSheet.disabled = false;
            highlightSheet.disabled = true;
            updateToggle();
        }
        discographyArtistId = artistId;

        if (artistId) {
            navigationObserver = new MutationObserver(addDiscographyToggle);
            navigationObserver.observe(document.body, { childList: true, subtree: true });
            addDiscographyToggle();
        }
    }

    Spicetify.Platform.History.listen(onNavigate);
    onNavigate(Spicetify.Platform.History.location);
})();