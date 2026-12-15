class DataFetcher {
    constructor() {
    }

    /**
     * Searches for songs with the iTunes Search API (free, no API key).
     * Last.fm was used before, but since late 2026 its API requires a paid
     * Pro subscription and answers every request with error 33.
     *
     * @private
     * @param {string} name
     * @param {number} limit
     * @returns {Song[]} an array of Song objects
     */
    async getSongInfos(name, limit = 1) {
        // Ask for extra results: the same song often appears on several
        // albums (single, album, compilation) and duplicates are dropped below.
        const searchUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(name)}&media=music&entity=song&limit=${Math.min(limit * 5, 50)}`;

        const response = await fetch(searchUrl);
        if (!response.ok) {
            throw new Error(`Song search failed (HTTP ${response.status})`);
        }

        const result = await response.json();
        const seen = new Set();
        const songs = [];

        for (const track of result?.results ?? []) {
            if (!track.trackName || !track.artistName) continue;

            const key = `${track.artistName}|${track.trackName}`.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);

            songs.push(new Song({
                name: track.trackName,
                duration: track.trackTimeMillis,
                artist: { name: track.artistName },
                // iTunes artwork URLs accept any size; 600px matches the old Last.fm "extralarge".
                albumCoverUrl: track.artworkUrl100?.replace(/\/\d+x\d+bb\./, '/600x600bb.') ?? null,
            }));

            if (songs.length >= limit) break;
        }

        return songs;
    }

    /**
     * Searches for song lyrics on lrclib
     *
     * @private
     * @param {string} artistName
     * @param {string} trackName
     * @returns {object} song lyrics object
     */
    async getSongLyrics(artistName, trackName) {
        const response = await fetch(
            `https://lrclib.net/api/search?q=${encodeURIComponent(`${artistName} ${trackName}`)}`,
            {
                method: 'GET',
            }
        );

        const result = await response.json();

        const filteredResult = result.filter(
            (data) =>
                data.trackName.toLowerCase().trim() ===
                trackName.toLowerCase().trim()
        );

        return filteredResult[0] ?? result[0] ?? null;
    }
}
