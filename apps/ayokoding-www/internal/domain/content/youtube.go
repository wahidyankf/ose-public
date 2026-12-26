package content

import "regexp"

// youtubeIDPattern is the alphabet and length of a YouTube video ID. An authored ID outside it produces no embed, so
// authored input cannot inject an attribute or a URL.
var youtubeIDPattern = regexp.MustCompile(`^[A-Za-z0-9_-]{11}$`)

// YouTubeEmbedHTML returns the embed for one YouTube video ID, or the empty string when the ID is malformed. The
// markup follows the previous site's embed: a 16:9 wrapper, an iframe with an accessible title, the allow list,
// full-screen permission, and lazy loading. The domain is the privacy-enhanced embed the lesson tests pin. The
// fixture seed calls the same function, so the fixture and the real corpus render one implementation.
func YouTubeEmbedHTML(id string) string {
	if !youtubeIDPattern.MatchString(id) {
		return ""
	}
	return `<div data-youtube-embed><iframe src="https://www.youtube-nocookie.com/embed/` + id +
		`" title="YouTube video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"` +
		` allowfullscreen loading="lazy"></iframe></div>`
}
