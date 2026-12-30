export function requestCoords(onSuccess, onError) {
  if (!navigator.geolocation) {
    onError('GPS Unsupported');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    function (pos) {
      onSuccess(pos.coords.latitude.toFixed(4), pos.coords.longitude.toFixed(4));
    },
    function () {
      onError('Location Failed');
    }
  );
}
