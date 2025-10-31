export const mockNewsHtml = `
<!DOCTYPE html>
<html>
<head>
    <title>Economy News</title>
</head>
<body>
    <div class="news-container">
        <div class="article-item">
            <h2 class="title">경제 성장률 3.2% 기록</h2>
            <p class="summary">올해 2분기 경제 성장률이 전년 동기 대비 3.2%를 기록했다고 발표했습니다.</p>
            <a href="/economy/article/12345" class="link">자세히 보기</a>
        </div>
        
        <div class="article-item">
            <h2 class="title">코스피 2,600선 돌파</h2>
            <p class="summary">국내 증시가 외국인 순매수에 힘입어 코스피 지수가 2,600선을 돌파했습니다.</p>
            <a href="/stock/article/12346" class="link">자세히 보기</a>
        </div>
        
        <div class="article-item">
            <h2 class="title">반도체 수출 급증</h2>
            <p class="summary">지난달 반도체 수출이 전년 동월 대비 15% 증가하며 무역수지 개선에 기여했습니다.</p>
            <a href="/trade/article/12347" class="link">자세히 보기</a>
        </div>
        
        <!-- Invalid article - missing title -->
        <div class="article-item">
            <p class="summary">제목이 없는 기사입니다.</p>
            <a href="/invalid/article/12348" class="link">자세히 보기</a>
        </div>
        
        <!-- Invalid article - missing link -->
        <div class="article-item">
            <h2 class="title">링크가 없는 기사</h2>
            <p class="summary">이 기사는 링크가 없습니다.</p>
        </div>
    </div>
</body>
</html>
`;

export const mockEmptyHtml = `
<!DOCTYPE html>
<html>
<head>
    <title>Empty Page</title>
</head>
<body>
    <div class="news-container">
        <!-- No articles -->
    </div>
</body>
</html>
`;

export const mockMalformedHtml = `
<!DOCTYPE html>
<html>
<head>
    <title>Malformed Page</title>
</head>
<body>
    <div class="news-container">
        <div class="article-item">
            <h2 class="title">제목만 있는 기사
            <!-- Missing closing tag and content -->
`;

export const expectedArticles = [
  {
    title: '경제 성장률 3.2% 기록',
    summary: '올해 2분기 경제 성장률이 전년 동기 대비 3.2%를 기록했다고 발표했습니다.',
    url: 'https://example-news.com/economy/article/12345'
  },
  {
    title: '코스피 2,600선 돌파',
    summary: '국내 증시가 외국인 순매수에 힘입어 코스피 지수가 2,600선을 돌파했습니다.',
    url: 'https://example-news.com/stock/article/12346'
  },
  {
    title: '반도체 수출 급증',
    summary: '지난달 반도체 수출이 전년 동월 대비 15% 증가하며 무역수지 개선에 기여했습니다.',
    url: 'https://example-news.com/trade/article/12347'
  }
];