export function fetchJson(path) {
  return fetch(path).then(function (response) {
    return response.json();
  });
}
