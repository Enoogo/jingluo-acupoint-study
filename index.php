<?php declare(strict_types=1); ?><!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="面向中西医临床医学专业的经络穴位学习工具">
<title>经络研习所 · 人体经络与穴位学习</title>
<link rel="stylesheet" href="./assets/style.css"><link rel="stylesheet" href="./assets/notes.css"><link rel="stylesheet" href="./assets/quiz.css"><link rel="stylesheet" href="./assets/anatomy.css"><link rel="stylesheet" href="./assets/layout.css">
</head><body>
<div class="app-frame">
  <header class="topbar">
    <div class="brand-lockup"><div class="brand-mark" aria-hidden="true">络</div><div><div class="brand-name">经络研习所</div><div class="brand-subtitle">中西医临床医学 · 经络穴位学习系统</div></div></div>
    <div class="topbar-actions"><button class="icon-button drawer-toggle" id="menuToggle" title="打开经络目录" aria-label="打开经络目录">☰</button><div class="search-box"><span class="search-icon" aria-hidden="true">⌕</span><input id="globalSearch" type="search" placeholder="搜索穴位、编码、主治或经络" autocomplete="off"><kbd>⌘ K</kbd></div><button class="icon-button" id="exportProgress" title="导出学习记录" aria-label="导出学习记录">⇩</button><button class="icon-button" id="importProgress" title="导入学习记录" aria-label="导入学习记录">⇧</button><input id="importFile" type="file" accept="application/json" hidden><button class="icon-button" id="resetProgress" title="清除本机学习记录" aria-label="清除本机学习记录">↺</button></div>
  </header>
  <main class="app-shell">
    <aside class="sidebar" aria-label="经络导航">
      <div class="sidebar-heading"><div><span class="eyebrow">CURRICULUM</span><h1>经络目录</h1></div><span class="count-pill" id="meridianCount">14</span></div>
      <div class="progress-card"><div class="progress-card-head"><span>学习进度</span><strong id="progressText">0%</strong></div><div class="progress-track"><span id="progressBar"></span></div><div class="progress-meta"><span id="masteredCount">0 个穴位已掌握</span><span id="totalPointCount">103 个核心穴位</span></div></div>
      <div class="nav-group"><div class="nav-label">主干经脉</div><div id="primaryNav" class="meridian-nav"></div></div>
      <div class="nav-group"><div class="nav-label">奇经与学习框架</div><div id="extraNav" class="meridian-nav"></div><button class="framework-button" id="frameworkButton"><span>＋</span>络脉 · 经别 · 经筋</button></div>
      <div class="sidebar-note"><span class="note-dot"></span><p>“寸”均指同身寸。体表定位请结合骨性标志与教材复核。</p></div>
      <section class="points-section" id="pointsSection"><div class="section-head"><div><span class="eyebrow">HIGH-FREQUENCY POINTS</span><h3 id="pointsHeading">临床高频穴位</h3></div><span class="result-count" id="resultCount"></span></div><div class="point-grid" id="pointGrid"></div></section><section class="learning-strip"><div class="learning-icon">✦</div><div><strong>学习提示</strong><p id="learningTip">先记“循行主线”，再用原穴、络穴、合穴建立临床联想。每天复习 5 个穴位，效果比一次性背诵更稳定。</p></div><button id="randomPoint" class="text-button">随机抽查 <span>→</span></button></section>
    </aside>
    <section class="workspace" aria-label="学习内容">
      <div class="workspace-toolbar"><div><span class="eyebrow" id="sectionEyebrow">OVERVIEW · 14 MERIDIANS</span><h2 id="pageTitle">经络总览</h2></div><div class="toolbar-actions"><div class="segmented-control" role="tablist" aria-label="内容视图"><button class="segment active" data-mode="overview" role="tab">经络</button><button class="segment" data-mode="points" role="tab">穴位库</button></div><button class="quiz-button" id="quizButton">开始测验</button><button class="filter-button" id="filterButton">筛选 <span>⌄</span></button><button class="icon-button detail-toggle" id="detailToggle" title="打开穴位详情" aria-label="打开穴位详情">▤</button></div></div>
      <div class="filter-drawer" id="filterDrawer" hidden><div class="filter-row"><span>身体区域</span><div class="filter-chips" id="regionFilters"></div></div><div class="filter-row"><span>标签</span><div class="filter-chips" id="tagFilters"></div></div></div>
      <section class="hero-grid"><div class="body-card"><div class="card-head"><div><span class="eyebrow">3D ANATOMY · 360° 旋转</span><h3>三维人体经络</h3></div><div class="view-switch"><span class="view-badge">可交互模型</span><button class="view-button" id="reset3D" title="重置三维视角">重置视角</button></div></div><div class="anatomy-controls" id="anatomyControls"><span>解剖层</span><button class="anatomy-button active" data-layer="skin">皮肤</button><button class="anatomy-button" data-layer="muscle">肌肉</button><button class="anatomy-button" data-layer="bone">骨骼</button><button class="anatomy-button" data-layer="organs">脏腑</button></div><div class="body-map-wrap"><canvas id="body3dCanvas" class="body3d-canvas" aria-label="可旋转的三维人体经络穴位图"></canvas><div class="body3d-hint" id="body3dHint">拖动旋转 360° · 上下俯仰 · 滚轮缩放</div><div class="map-legend"><span class="legend-line"></span><span>经络轨迹</span><span class="legend-dot"></span><span>穴位标记</span></div></div></div><div class="meridian-focus-card" id="meridianFocus"></div></section>
    </section>
    <aside class="detail-panel" id="detailPanel" aria-label="穴位详情"><div class="detail-empty" id="detailEmpty"><div class="empty-orbit">◎</div><h3>选择一个穴位</h3><p>点击人体图上的标记，或从下方穴位卡片进入详细学习。</p></div><div class="detail-content" id="detailContent" hidden></div></aside>
  </main>
  <div class="drawer-backdrop" id="drawerBackdrop" hidden></div>
  <footer class="app-footer"><span>经络研习所 · 学习版</span><span>数据依据国家标准穴位命名与常用教材整理</span><span class="footer-warning">仅供学习，针灸操作须由持证专业人员完成</span></footer>
  <div class="quiz-modal" id="quizModal" hidden><div class="quiz-dialog"><div class="quiz-top"><span class="eyebrow">REVIEW MODE · 间隔复习</span><button class="detail-action" id="closeQuiz">×</button></div><div id="quizBody"></div></div></div>
</div>
<script src="./assets/data.js"></script><script src="./assets/app.js"></script>
</body></html>
