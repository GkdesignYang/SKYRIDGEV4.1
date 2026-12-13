# SKYRIDGE 云脊 V4.1 网页运行版

包含修复后的 IDF 座舱。HTML、JavaScript、WebAssembly 和全部运行资源已打包，无需构建、安装依赖或配置 API。

## 上传到 GitHub Pages

1. 解压 ZIP，把解压目录内的全部文件上传到仓库的 `main` 分支根目录。确认 `index.html` 和 `engine.wasm` 位于同一级，保留 `.nojekyll` 文件。
2. 在仓库 **Settings → Pages → Source** 选择 **Deploy from a branch**，指定 **main / (root)** 并保存。
3. 部署完成后，点击 Pages 设置里的 **Visit site**。电脑、平板和手机都使用同一个网址。

[GitHub Pages 官方配置说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 操作与本地试玩

- 电脑用方向键操作姿态，W / S 控制油门，C 切换座舱，P 暂停。
- 手机和平板使用触屏摇杆和油门滑杆。横屏可以获得更宽的视野。
- 浏览器需要支持 WebAssembly、Canvas 2D 和 ES 模块。优先使用 WebGL 2，兼容模式由 WebAssembly 渲染。
- 在解压目录运行 `python -m http.server 8000`，打开 http://localhost:8000 本地试玩。请通过 HTTP 或 HTTPS 访问。

## 数据与设计

- 地形采用 Mapzen / AWS Terrain Tiles，Terrarium 12 级，X 3956–3963、Y 2612–2619。数据来自全球高程资料，包括 USGS 和 NASA 的 SRTM、GMTED2010 等。https://registry.opendata.aws/terrain-tiles/ 和 https://github.com/tilezen/joerd/blob/master/docs/attribution.md
- 地形采用近似局部投影，使用了高度夸张、航场平整和细节扰动。机场和任务为虚构场景。地表材质由高程、坡向、遮蔽、植被、雪线与程序纹理生成。
- 新的谷底河道、局部海岸线和林地分布经过艺术调整。scenery.py 用 2048 × 2048 的高程数组生成地表、法线与覆盖率图，以及可平铺波场。biomes.mjs 生成 16 种植物与岩石图形。近景植被使用面向镜头的透明贴片。远处噪声、遮蔽和实拍纹理补充地表细节。
- 岩石、草叶和泥土的底纹来自 Poly Haven，以 CC0 提供。[Aerial Rocks 02](https://polyhaven.com/a/aerial_rocks_02)、[Leafy Grass](https://polyhaven.com/a/leafy_grass)、[Aerial Ground Rock](https://polyhaven.com/a/aerial_ground_rock)
- 河道、湖面、峡湾和外海采用不同波谱采样、流速和泡沫强度。反射使用地形高度和天空环境近似。WebGL 2 在云雾天气使用分层体采样。WebAssembly 兼容渲染使用天空全景、流动噪声与雾效。各场景均使用游戏光照和天气。
- 天空采用 Poly Haven 的 Kloofendal 48d Partly Cloudy (Pure Sky)，CC0。https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky
- 机模、涂装、座舱、界面与剧情为原创游戏设计。气动系数、开关、音响等为娱乐用途设计，不适用于真实飞行。

