/* 업무관리 알림 중계 (Google Apps Script)
   브라우저는 알림 서버로 직접 보낼 수 없어서 이 스크립트가 대신 전달한다.
   내용은 보내는 기기에서 이미 암호화되어 있어 여기서는 읽을 수 없고, 아무것도 저장하지 않는다. */

// 크롬·삼성 인터넷, 아이폰, 파이어폭스, 엣지의 알림 서버로만 전달한다
var ALLOWED = /^https:\/\/(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)\//;

function doPost(e) {
  var list = JSON.parse(e.postData.contents).list.slice(0, 20);
  var result = list.map(function (m) {
    if (!ALLOWED.test(m.to) || String(m.body).length > 6000) return 400;
    try {
      return UrlFetchApp.fetch(m.to, {
        method: 'post',
        contentType: 'application/octet-stream',
        headers: { 'Authorization': m.auth, 'Content-Encoding': 'aes128gcm', 'TTL': '86400', 'Urgency': 'high' },
        payload: Utilities.base64Decode(m.body),
        muteHttpExceptions: true
      }).getResponseCode();
    } catch (err) {
      console.error(err);
      return 500;
    }
  });
  return ContentService.createTextOutput(JSON.stringify({ s: result })).setMimeType(ContentService.MimeType.JSON);
}

// 주소를 브라우저로 열었을 때 켜져 있는지 확인하는 용도
function doGet() {
  return ContentService.createTextOutput('업무관리 알림 중계가 켜져 있습니다.');
}
