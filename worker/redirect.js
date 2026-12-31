// the first address was longer, so it forwards to the short one
export default {
  fetch(request) {
    const { pathname, search } = new URL(request.url);
    return Response.redirect("https://labelkaki.pages.dev" + pathname + search, 301);
  },
};
