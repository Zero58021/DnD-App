const fs = require('fs');
fetch('https://www.youtube.com/results?search_query=dragon+breathing+fire+loop')
  .then(r => r.text())
  .then(t => {
    const match = t.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
    console.log("FOUND VIDEO:", match ? match[1] : 'not found');
  })
  .catch(console.error);
