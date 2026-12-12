import { OSS } from '../assetBase.js'
import { useState, useRef, useEffect, useCallback } from 'react'
import { initReveal } from '../scrollReveal'
import { getSrcSet, SIZES } from '../imageSrc'
import Lightbox from './Lightbox'
import './Projects.css'

const CATEGORIES = [
  {
    id: 'edc',
    label: 'EDC',
    subcategories: [
      {
        id: 'pen',
        label: '笔',
        items: [
          /* 2026-12-06 用户要求:卡片名素翰 → STILL · 钢笔式毛笔 */
          { id: 'pen-1', title: 'STILL · 钢笔式毛笔', image: OSS + '/images/edc/pen-1/1.png', heroVideo: OSS + '/images/edc/pen-1/hero.mp4', tagline: ['口袋藏笔墨', '钛制见风骨'], year: '2026', duration: '20 周', type: '文具设计', skills: '概念 · 手绘 · 建模渲染 · 方案评估 · 打样落地', heroBg: 'dark', heroClass: 'brush', brief: '传统毛笔笔触与现代钢笔形态的融合', metaImage: OSS + '/images/edc/pen-1/2.png', metaLink: 'https://www.kickstarter.com/projects/419657217/still-a-titanium-brush-pen-that-slows-you-down?ref=discover_saved_projects&category_id=28', fullPageImage: OSS + '/images/edc/pen-1/6.png', fullPageImageFull: true,
          /* 2026-12-06 用户要求:首页卡片图右下角紧贴放小图 K */
          cardBadge: OSS + '/images/K.png',
          /* 图6 下方产品解读(2026-11-29 用户要求):居中大标题「产品解读」
             +居中小标题「1.可替换内芯设计」(紧贴下图)+图6-1(版心宽度) */
          /* 2026-11-29 用户要求:图6 与「产品解读」之间插一张图6-0
             (版心宽度,带浮动阴影,与上下均留间隙) */
          productImage0: OSS + '/images/edc/pen-1/6-0.jpg',
          productTitle: '产品解读',
          /* 2026-11-29 用户要求:产品解读条目(1-5,标题同档字号、各自
             紧贴下图、图均版心宽度):1.可替换内芯设计/2.可视化余量设计/
             3.搁笔功能设计/4.笔身配比平衡设计/5.笔尖毛刷粗细自适应 */
          productItems: [
            { sub: '1.可替换内芯设计', image: OSS + '/images/edc/pen-1/6-1.png' },
            { sub: '2.可视化余量设计', image: OSS + '/images/edc/pen-1/6-2.png' },
            { sub: '3.搁笔功能设计', image: OSS + '/images/edc/pen-1/6-3.jpg',
              /* 2026-11-29 用户要求:标题下居中小字描述(图上方) */
              note: ['笔盖采用可分离旋合结构，旋开取下后可倒置放置，依靠自身轮廓形成稳定支撑，', '一物两用，兼顾收纳防护与承托功能，书写间歇可直接承托笔身，', '避免笔尖沾染桌面、滚动滑落，小巧便携，无需额外携带笔搁。'] },
            { sub: '4.笔身配比平衡设计', image: OSS + '/images/edc/pen-1/6-4.png' },
            { sub: '5.笔尖毛刷粗细自适应', image: OSS + '/images/edc/pen-1/6-5.png' },
          ],
          // Closing images — full-bleed (edge to edge) and shown at their own
          // aspect ratio, so a tall one runs over several screens.
          endImages: [{ src: OSS + '/images/edc/pen-1/11-hd.webp', w: 2560, h: 3429 }],
          research: [
            {
              insight: '如果一支笔的功能不仅仅是用来在纸上做标记呢？',
              caption: '如果它能配合你思绪的节奏——需要思考时缓慢，需要被听见时表达自己？',
              /* 2026-12-06 用户要求:这句话放一行,不要分行 */
              captionNowrap: true,
              images: [
                { src: OSS + '/images/edc/pen-1/3.png', ratio: 'wide', fit: 'full', w: 3800, h: 1920 },
              ],
            },
            {
              layout: 'side',
              label: 'unmet needs 1',
              insight: '从繁复到轻便',
              caption: '传统毛笔依赖砚台、墨条方可使用，场景受限且准备冗长。这款钢笔式毛笔内置墨囊，省去研墨环节，保留软笔笔锋的同时兼顾便携性。',
              images: [
                { src: OSS + '/images/edc/pen-1/4.png', ratio: 'wide', fit: 'full', w: 4500, h: 2400 },
              ],
            },
            {
              layout: 'side',
              label: 'unmet needs 2',
              insight: '材质更替，减少废弃',
              caption: '塑料笔身易断、生命周期短，是常见的快速消耗品。钛合金材质经 CNC 精密加工，笔身坚固耐损，便于维护，一支可长久使用。',
              images: [
                { src: OSS + '/images/edc/pen-1/5.png', ratio: 'wide', fit: 'full', w: 4500, h: 2400 },
              ],
            },
            {
              pest: {
                heading: '书写工具行业宏观背景分析',
                cards: [
                  {
                    id: 'P',
                    title: '政策',
                    preview: '环保与文化政策双向加持',
                    detailTitle: '环保与文化政策双向加持',
                    detail: '各国限塑令与绿色消费政策逐步落地，一次性塑料文具的使用场景持续收窄，耐用可循环的书写工具获得政策支持；同时传统文化复兴的政策导向，也让软笔书写品类重回大众视野。',
                    image: OSS + '/images/edc/pen-1/111.png', // 2026-11-26 用户换图(原占位 4.png)
                  },
                  {
                    id: 'E',
                    title: '经济',
                    preview: '消费升级催生高端文具需求',
                    detailTitle: '消费升级催生高端文具需求',
                    detail: '文具消费从功能性向品质感、情绪价值升级，消费者愿意为设计精良、经久耐用的书写工具支付溢价，高端文创与可持续文具市场规模稳步增长。',
                    image: OSS + '/images/edc/pen-1/222.png', // 2026-11-26 用户换图(原占位 5.png)
                  },
                  {
                    id: 'S',
                    title: '社会',
                    preview: '慢书写文化回归日常场景',
                    detailTitle: '慢书写文化回归日常场景',
                    detail: '国潮文化兴起带动传统书写热度回升，大众开始追求书写的仪式感与放松感，钢笔式毛笔兼顾日常便携与软笔体验，适配碎片化练字、手账记录等多元生活场景。',
                    image: OSS + '/images/edc/pen-1/333.jpg', // 2026-11-26 用户换图(原占位 11.jpg)
                  },
                  {
                    id: 'T',
                    title: '技术',
                    preview: '精密制造工艺成熟落地',
                    detailTitle: '精密制造工艺成熟落地',
                    detail: '钛合金 CNC 精密加工工艺成本下探，金属笔身量产可行性提升；同时软笔头储墨技术持续优化，兼顾出墨流畅度与使用寿命，支撑产品的性能与品质。',
                    image: OSS + '/images/edc/pen-1/444.png', // 2026-11-26 用户换图(原占位 22.jpg)
                  },
                ],
              },
            },
            {
              goal: {
                heading: '目标',
                /* 2026-12-06 用户要求:按用户换行格式(两行);同日:字号改
                   小标题档 */
                text: '本项目旨在打造一款适合海外用户书写习惯、符合欧美极简审美、结构稳定的新一代钢笔式毛笔，\n填补「传统硬尖钢笔」与「专业艺术软笔」之间的市场空白',
                highlights: ['极简审美', '结构稳定'],
              },
            },
          ],
          /* 2026-11-29 用户要求:「目标」小字下方插一张图5-1(版心宽度),
             与下面的图6 留一点间隙 */
          goalImage: OSS + '/images/edc/pen-1/5-1.jpg',
          showcase: [
            { type: 'video', src: OSS + '/images/edc/pen-1/draw-write.mp4', title: '书写绘画一笔覆盖', text: '从户外水墨速写到手写日常记录，钢笔式毛笔兼具自然软笔质感，适配创作与日常书写的不同场景。' },
            { type: 'video', src: OSS + '/images/edc/pen-1/line-weight.mp4', title: '运笔轻重，粗细随心', text: '依托软质笔尖的弹性，通过控制运笔力度即可呈现粗细多变的线条，轻行纤细、重按浑厚，还原传统毛笔的笔触表现。' },
            { type: 'video', src: OSS + '/images/edc/pen-1/anti-roll.mp4', title: '防滚结构设计', text: '笔帽采用非圆柱的切面形态，扩大桌面接触支撑面，有效防止笔具滚落，兼顾外观辨识度与实用性能。' },
            { type: 'video', src: OSS + '/images/edc/pen-1/pen-rest.mp4', title: '凹槽承托，停笔稳妥', text: '笔帽可独立充作笔搁，表面凹槽既是设计符号也可承托笔身，桌面临时放置时不易滚落，兼顾美观与实用。' },
          ],
          finalGrid: {
            title: '最终呈现',
            /* 2026-11-29 用户要求:四张堆叠滚动图改为可编辑家具同款
               横滚轮播(下方按钮+鼠标拖拽切换),标题与收尾图保留 */
            carousel: true,
            /* 2026-11-29 用户要求:横滚轮播与「最终众筹价格」之间插入
               图color(版心宽度) */
            colorImage: OSS + '/images/edc/pen-1/color.png',
            images: [
              { src: OSS + '/images/edc/pen-1/11.jpg' },
              { src: OSS + '/images/edc/pen-1/22.jpg' },
              { src: OSS + '/images/edc/pen-1/33.jpg' },
              { src: OSS + '/images/edc/pen-1/44.jpg' },
            ],
            /* 堆叠图下方收尾图(2026-11-08 用户要求):7.png 版心宽;
               渲染在 FinalStack section 之外的兄弟 section——在堆叠 section
               内部加图会移动 section 底缘、破坏标题与末卡的同步上移 */
            trailingImage: OSS + '/images/edc/pen-1/7.png',
            /* 图 7 上方大标题(2026-11-08 用户要求) */
            trailingTitle: '最终众筹价格',
          },
        },
          /* 2026-12-06 用户要求:卡片名棱光 → Lumink · 棱光钢笔 */
          { id: 'pen-2', title: 'Lumink · 棱光钢笔', image: OSS + '/images/edc/pen-2/2.png', heroVideo: OSS + '/images/edc/pen-2/hero.mp4', tagline: ['棱面折射光影', '几何铸就锋芒'], year: '2026', duration: '12 周', type: '文具设计', skills: 'CMF，结构优化', heroBg: '#e6e6e6', heroClass: 'prism', brief: '几何棱面切割，光与金属的视觉交响', metaImage: OSS + '/images/edc/pen-2/meta.png', metaLink: 'https://www.kickstarter.com/projects/1516711080/lumink-ti-pen-pocket-to-full-size-transforming-in-seconds?ref=discover_saved_projects&category_',
          /* 2026-12-06 用户要求:首页卡片图右下角 K 小图 */
          cardBadge: OSS + '/images/K.png',
            /* ── 色彩・材质・工艺 图文台阶滚动(2026-11-11 用户要求) ──
               标题钉住,每滚动一页切换一组左图右文(3-1..3-6 与文字
               一一对应);2026-11-14 用户:右文拆成 大标题(title)+
               小字描述(text)两部分;title/text 均为占位文案,后续替换 */
            cmf: {
              title: '色彩・材质・工艺',
              steps: [
                { image: OSS + '/images/edc/pen-2/3-1.png', title: '钛黑石洗', text: '滚筒石洗研磨，时长 4–12h，Ra1.2–2.5μm，物理无镀层。\n雾面哑光，抗指纹、耐磕碰，掩盖划痕，适合偏爱器物随使用形成专属包浆质感的硬核人群。' },
                { image: OSS + '/images/edc/pen-2/3-2.png', title: '钛拉丝', text: '定向砂带 / 砂轮拉丝，纹理单向连续，Ra0.4–1.2μm，物理打磨，无镀层。\n规整定向线性纹理，精致利落、柔和低反光，现代工业感，适配偏爱整洁细腻、简约科技风城市通勤和实用的用户。' },
                { image: OSS + '/images/edc/pen-2/3-3.png', title: '钛合金闪电纹', text: '脉冲阳极氧化，局部高压放电，电压 40–100V，纳米级氧化膜，Ra0.8–1.6μm。\n枝状闪电独纹，随光幻彩，辨识度极强；适合追求限量、个性视觉效果的EDC收藏玩家' },
                { image: OSS + '/images/edc/pen-2/3-4.png', title: '钛冰花', text: '高温金相结晶 + 阳极氧化，控温 800℃左右，Ra0.6–1.4μm，晶斑大小可控。\n冰晶状细碎晶纹，柔光幻彩，肌理温润细腻，艺术氛围感强，适合偏爱雅致独特、收藏向EDC玩家' },
                { image: OSS + '/images/edc/pen-2/3-5.png', title: '锆合金抛光', text: '多级精抛 + 电解抛光，Ra0.05–0.1μm。\n手感顺滑，极易留指纹、怕划痕，轻奢高级金属质感，适合追求镜面精致感、收藏向EDC玩家' },
                { image: OSS + '/images/edc/pen-2/3-6.png', title: 'PEI', text: '数控机加工，Ra0.8–3.2μm。\n半透琥珀质感，轻质高强、耐温抗腐，低金属感，轻量化稳定耐用，适合偏爱轻量化、户外通勤、无金属EDC的玩家。' },
              ],
            },
            /* ── 台阶滚动之后的整页大图(2026-11-13 用户要求:3-6 滚完后
               下一页面放图 4,页面大小=占满一屏) ── */
            pageImage: OSS + '/images/edc/pen-2/4.png',
            /* ── 图 4 之后(2026-11-14 用户要求):半页黑底大标题 +
               图 5 页面宽度左右贴边、响应式缩放、完整显示 ── */
            closingTitle: '藏于方寸，落笔从容',
            pageImage2: OSS + '/images/edc/pen-2/5.png',
            /* ── 图 5 之后(2026-11-15 用户要求):再来半页大标题「棱光」
               + 图 6 同规(页面宽度贴边、响应式缩放、完整显示)── */
            closingTitle2: '“棱光”', /* 2026-11-15 用户要求:加双引号 */
            pageImage3: OSS + '/images/edc/pen-2/6.png',
            /* ── 图 6 下方视频 11(2026-11-15 用户要求):版心宽度、
               与图 6 有间隔(HEVC 已转 H.264)── */
            closingVideo: OSS + '/images/edc/pen-2/11.mp4',
            /* ── 「棱光」半页与图 6 之间的小图 6-0(2026-11-15 用户要求):
               居中,大小比「棱光」两个字大一点 ── */
            midImage: OSS + '/images/edc/pen-2/6-0.png',
            /* ── 图 6 与视频 11 之间的小字(2026-11-15 用户要求):黑底、
               居中对齐,两行 ── */
            closingNote: '笔身采用多面切削造型，摒弃纯圆柱形态，打破圆形滚动惯性，平放时不易滚落桌面；\n棱角利落，同时强化握持防滑，兼具结构功能与工业视觉。',
            /* ── 视频 11 下方(2026-11-15 用户要求):大标题「钢笔拆解图」
               + 图 7,标题与图紧挨,标题与视频留间隙 ── */
            explodedTitle: '钢笔拆解图',
            explodedImage: OSS + '/images/edc/pen-2/7.png',
            /* ── 图 7 下方继续放图 8(2026-11-15 用户要求):版心宽度,
               与图 7 留 clamp 间隙 ── */
            image8: OSS + '/images/edc/pen-2/8.png',
            /* ── 图 8 下方继续放图 9(2026-11-15 用户要求):同版心宽度 ── */
            image9: OSS + '/images/edc/pen-2/9.png',
            /* ── 最后放图 10(2026-11-15 用户要求):白色背景;
               上方大标题「最终众筹价格」,样式与「钢笔拆解图」一致 ── */
            finalTitle: '最终众筹价格',
            finalImage: OSS + '/images/edc/pen-2/10.png',
            /* ── 图 10 下方放图 11(2026-11-15 用户要求):全屏
               (与图 4 同规:桌面 100dvh cover 铺满,<1024 完整贴边) ── */
            image11: OSS + '/images/edc/pen-2/11.jpg',
          },
          /* ── 夹爪笔(2026-11-12 用户要求:首页笔类第三张卡)──
               图片/文案待用户提供:图片放入 public/images/edc/pen-4/,
               数据补齐后删除 minimal 即可恢复完整板块 */
          { id: 'pen-4', title: '夹爪笔', image: OSS + '/images/edc/pen-4/000.png', year: '2026', duration: '2 周', type: '文具设计', skills: '概念 · 手绘 · 建模', heroBg: 'light', brief: '模块化换芯笔，一物多用。',
            /* 2026-12-03 用户要求:开始做卡片内容——首图=图111
               (页面宽度全档贴边、响应式缩放);往下滚时底部渐变溶解,
               与其他静态首图(firstFade)同款;取消 minimal 占位态 */
            firstImage: OSS + '/images/edc/pen-4/111.jpg',
            firstFade: true,
            firstAspect: '2752 / 1536',
            /* 2026-12-03 用户要求:卡片内首图以下背景全部白色 */
            metaWhite: true,
            /* 2026-12-03 用户要求:四行字下居中大标题(问句档,原
               「问题剖析」已换掉)+紧接图1(版心宽度)+图1 下四行
               问题描述 */
            problemTitle: '是否有一种结构可以打破不同品牌笔芯之间的规格壁垒？',
            problemLines: [
              '规格绑定：绝大多数成品笔采用定制笔仓，仅支持原厂配套笔芯，跨品牌无法通用',
              '资源浪费：手里留存的其他规格闲置笔芯无法匹配笔身，用完后只能选购原厂耗材，否则只能闲置或丢弃',
              '成本偏高：品牌原装笔芯溢价普遍更高，长期使用耗材支出更大',
              '体验割裂：用户需要同时持有多支笔，才能适配不同手感、类型的笔芯',
            ],
            problemImage: OSS + '/images/edc/pen-4/1.jpg',
            /* 2026-12-03 用户要求:问题描述下方——居中大标题
               「本产品通过夹爪夹持方案实现多规格兼容」+图2(版心宽度)
               +图2 下居中一段小字 */
            solutionTitle: '本产品通过夹爪夹持方案实现多规格兼容',
            solutionImage: OSS + '/images/edc/pen-4/2.png',
            solutionNote: [
              '支夹爪笔通过前端自适应夹持结构，跳出传统固定笔仓的尺寸限制，',
              '可适配全球主流书写品牌的不同类型、不同规格笔芯，',
              '打破不同品牌笔芯之间的规格壁垒。',
              '让用户不再被单一品牌的耗材体系绑定，获得更高的选择自由度与使用灵活性。',
            ],
            /* 2026-12-03 用户要求:再下面居中标题「如何使用?」
               +图3(版心宽度) */
            howTitle: '如何使用？',
            howImage: OSS + '/images/edc/pen-4/3.png',
            /* 2026-12-03 用户要求:再下面居中标题「CMF」+依次图4/图5/图6,
               每张版心宽度;2026-12-03 再改:去掉 CMF 大标题,三张图保留 */
            cmfImages: [
              OSS + '/images/edc/pen-4/4.png',
              OSS + '/images/edc/pen-4/5.png',
              OSS + '/images/edc/pen-4/6.png',
            ], },
          /* 2026-12-06 用户要求:首图改为文件夹中的图000——页面宽度全档
             贴边响应式缩放;点进卡片首图渐变出现(firstEnter,与影刃同款
             0.8s 淡入+微放大);往下滑时图片底部渐隐溶解入下方白色区
             (firstFade,与影刃首图同款) */
          /* 2026-12-06 用户要求:卡片名凝翎 → 凝翎 · 羽毛钢笔 */
          { id: 'pen-3', title: '凝翎 · 羽毛钢笔', image: OSS + '/images/edc/pen-3/feather-pen.png', year: '2026', duration: '3 周', type: '文具概念设计', skills: '概念 · 手绘 · 建模', heroBg: 'light', brief: '羽毛灵感，轻盈书写的诗意表达',
          firstImage: OSS + '/images/edc/pen-3/000.png', firstFade: true, firstAspect: '2752 / 1536', firstEnter: true,
          /* 2026-12-06 用户要求:首图下四行字背景纯白色 */
          metaWhite: true,
          /* 2026-12-06 用户要求:四行字下面放图(版心宽度);同日文件夹
             重编号,此图=1.png(原 2.png) */
          belowMetaImage: OSS + '/images/edc/pen-3/1.png',
          /* 2026-12-06 用户要求:再下面版心宽度左右两张图(左图2 贴版心
             左、右图3 贴版心右,中间小间隙,底部阴影浮起);同日:图2/图3
             居中下方各加小字描述 */
          belowMetaPair: {
            left: OSS + '/images/edc/pen-3/2.png',
            leftNote: '一端为暗尖钢笔，笔尖内藏于笔身，仅露出短小铱金尖，\n接触纸面即可导墨书写，笔迹细腻顺滑，适合日常练字与书写',
            right: OSS + '/images/edc/pen-3/3.png',
            rightNote: '另一端配备永恒笔尖，无需加注墨水，\n依靠耐磨笔尖与纸面摩擦留下字迹，可带来别样的书写体验，\n持久耐用，随手即可记录',
          },
          /* 2026-12-06 用户要求:再下面居中大标题 CMF + 图4(版心宽度) */
          cmfSectionTitle: 'CMF',
          cmfSectionImage: OSS + '/images/edc/pen-3/4.png',
          /* 2026-12-06 用户要求:再下面放图5(版心宽度),图5 区块内版心
             右边二分之一居中位置放小字描述 */
          pen3Image5: OSS + '/images/edc/pen-3/5.jpg',
          /* 2026-12-06 用户定稿换行格式(6 行+空行) */
          pen3Image5Note: '这支羽毛钢笔搭配同色系纹理稳定木笔托，笔身可平稳插入底座卡槽，稳固立放，\n羽毛轻盈舒展，与闪电纹理笔杆、金属配件相互呼应，\n书写时可取出使用，闲置时便于收纳摆放。\n\n整体造型复古雅致，线条舒展富有艺术感，\n放置于书桌、办公桌之上，既是一支颇具仪式感的书写笔，\n也可作为精致的桌面装饰摆件，为空间增添优雅的文艺氛围。', },
        ],
      },
      {
        id: 'pendant',
        label: '吊坠',
        items: [
          /* 2026-12-06 用户要求:卡片名氚管灯 → NoxTi · 氚管灯;同日:
             首页卡片图右下角 K 小图 */
          { id: 'pendant-1', title: 'NoxTi · 氚管灯', image: OSS + '/images/edc/pendant-1/tritium-card.png', cardBadge: OSS + '/images/K.png', heroVideo: OSS + '/images/edc/pendant-1/hero.mp4', tagline: '暗夜微光，恒久自明', year: '2025', duration: '28 周', type: '饰品设计', skills: '概念 · 手绘 · 建模渲染 · 方案评估 · 打样落地', heroBg: 'dark', heroClass: 'tritium', heroTextAfterVideo: true, brief: '自发光氚管，暗夜中的恒久微光', metaImage: OSS + '/images/edc/pendant-1/2.png', metaLink: 'https://www.kickstarter.com/projects/459774293/noxti-a-titanium-glow-tube-light-for-everyday-carry?ref=discovery&term=tritium&total_hits=86&category_id=28', statement: { text: '当最后一盏灯熄灭时，你口袋里还有什么会发光？', image: OSS + '/images/edc/pendant-1/1.jpg' } },
          /* 2026-12-06 用户要求:卡片名mini打火机 → Pyra · 迷你打火机;
             同日:首页卡片图右下角 K 小图 */
          { id: 'pendant-3', title: 'Pyra · 迷你打火机', image: OSS + '/images/edc/pendant-3/card-780.png', cardBadge: OSS + '/images/K.png', heroImage: OSS + '/images/edc/pendant-3/1.jpg', tagline: '掌间微焰，一触即燃', taglineRight: true, year: '2026', duration: '14 周', type: '工具设计', skills: '概念 · 手绘 · 建模渲染 · 方案评估 · 打样落地', heroBg: 'dark', heroClass: 'lighter', heroNoPadding: true, brief: '掌心大小的极简点火工具',
            /* 图文联动滚动板块(卡片内第一个板块):左图右文共用同一 scrollYProgress,
              图片在 snap 进度卡点一次性弹出切换;wordIndex 绑定文字关键节点;
              两段文案空行分隔,每段首行空两格、段间空一行 */
            scrollReveal: {
              kicker: '滚动阅读',
              text: '在 铸造 与 机床 加工 技术 诞生 之前， 人类 想要 将 一整块 金属 塑造成 可用的 器物， 几乎 只能 依靠 反复 锤打 的 方式。 将 熔炼 得到 的 铜锭、 金坯、 银片 置于 砧上， 工匠 手持 锤子， 一下 接 一下 敲打 延展， 让 金属 慢慢 延展、 弯曲、 起形， 最终 敲打出 碗、 盘、 壶、 各类 装饰 饰片。 这项 依靠 外力 锻打 延展 金属 的 技法， 便是 古老 而 质朴 的 金属 成型 工艺 —— 锤揲。\n\n而 我们 所见 的 锤纹， 正是 这套 手工 成型 过程 里 无法 彻底 抹去 的 天然 副产品。 工匠 每 一次 落锤， 都会 在 柔韧 的 金属 表层 留下 一处 深浅 不一 的 凹坑。 器物 轮廓 逐渐 成型 的 同时， 层层 叠叠 的 锤痕 也 随之 铺满 表面。 这些 错落 的 印记 不是 刻意 附加 的 装饰， 是 锤揲 这个 工艺 动作 最 直观 的 留存， 是 锻造 的 全过程 刻印 在 器物 之上 的 指纹， 把 工匠 劳作 的 节奏、 力道 与 时间， 永久 封存 在 金属 表面。',
              images: [
                /* 2026-12-06 用户要求:四张图换成文件夹中的 1-1..1-4 */
                { wordIndex: 0, snap: 0, src: OSS + '/images/edc/pendant-3/1-1.jpg', alt: '铸造之前的金属——锤打的起点' },
                { wordIndex: 71, snap: 0.357, src: OSS + '/images/edc/pendant-3/1-2.jpg', alt: '锤揲工艺——落锤与砧' },
                { wordIndex: 114, snap: 0.574, src: OSS + '/images/edc/pendant-3/1-3.jpg', alt: '层层锤痕——铺满表面的印记' },
                { wordIndex: 155, snap: 0.78, src: OSS + '/images/edc/pendant-3/1-4.jpg', alt: '锤纹封存——器物上的指纹' },
              ],
              /* 光视频板块(滚动文字板块之后,2026-10-22):黑底,标题+循环视频
                 铺满版心宽度+居中小字(三段) */
              followUp: {
                heading: '它如何改变光？',
                video: OSS + '/images/edc/pendant-3/light.mp4',
                caption: '光滑金属表面是镜面反射，只留下一条干净的高光，\n锤纹把表面打碎成无数个朝向不同的小斜面，每个锤窝都是独立的反光点，表面于是从 "一条光" 变成 "一片流动的碎光"，\n在圆柱弧面上，锤窝的受光角度随弧度连续变化，纹理产生明暗渐变，看起来是 "活" 的。',
                /* 小字最后一段下方的全屏贴边大图(2026-10-23);图内下部分
                   两段小字叠在图底(同日追加,图底为纯黑渲染区,白字直接可读) */
                image: OSS + '/images/edc/pendant-3/2.png',
                imageCaption: '如果一个完整的机械打火机能做得足够小，可以每天携带——而且不会让人觉得是一次性的会怎样？\n一支用五级钛合金加工的微机械打火机，将完整的机械点火系统压缩到仅36毫米。',
                /* 图2 下方版心宽图 3(2026-10-23),与图 2 留 clamp(16,2.5vh,32) 间隙 */
                image2: OSS + '/images/edc/pendant-3/3.png',
                /* 图 3 下方中号字(2026-10-23,用户文案)+其下图 4
                   (2026-11-14 用户改:任何设备都左右贴边、无圆角) */
                quote: '一样物件，佩戴无感、可常伴身侧，便值得成为你的 EDC。',
                image3: OSS + '/images/edc/pendant-3/4.jpg',
                /* 2026-11-29 用户要求:图4 页面左边二分之一居中处叠
                   大标题(两行,白字,无横线) */
                image3Title: ['钥匙串挂载', '随取随用'],
                /* 图 4 下方版心宽图 5(2026-10-23);图内顶部一行小字叠在图顶 */
                image4: OSS + '/images/edc/pendant-3/5.png',
                image4Caption: '每一毫米都有其职责。',
                /* 图 5 下方图 6(2026-10-23):左右贴住网页两边,全屏贴边无圆角 */
                image5: OSS + '/images/edc/pendant-3/6.png',
              },
            },
            /* 钢笔式毛笔同款视频+文字板块(2026-10-23,用户要求):左视频右文字,
               右文字随滚动 sticky 钉住、到下一个视频钉住上移,逻辑与 pen-1
               showcase 完全一致;先占位,后续用户替换视频与文案 */
            showcase: [
              { type: 'video', src: OSS + '/images/edc/pendant-3/1.mp4', title: '旋擦即燃，长时续航', text: '旋击擦，一触便引燃。\n稳定持火可达 6 分钟，无感随身，成为日常可靠的 EDC 火种。' },
              { type: 'video', src: OSS + '/images/edc/pendant-3/2.mp4', title: '氚光标识，随形定制', text: '自带氚管自发光，暗夜之中一眼就能定位火种；\n同时支持个性化定制，把独属于你的标记颜色藏进随身EDC。' },
              { type: 'video', src: OSS + '/images/edc/pendant-3/3.mp4', title: '钥匙扣搭载，随身无负担', text: '自带挂孔，轻松挂于钥匙扣，随钥匙一同携带，取用随手即得。' },
              { type: 'video', src: OSS + '/images/edc/pendant-3/4.mp4', title: '不惧涉水，可靠依旧', text: '具备防水性能，偶遇泼溅和短时浸水也不影响点火，户外复杂场景更安心。' },
            ],
            /* showcase 下方白底板块(2026-10-23,用户要求):大标题「短小，且精悍」
               + 7/8 两图并排,两张合计版心宽 min(1400,vw−48);图 9(2026-10-23)
               在其下版心全宽,左下角叠一行小字;图 10-13(2026-10-24)在图 9
               下方两行四图(2×2),每图悬停轻微放大;7/8/9/10-13 之间统一小
               缝隙;视频 5(2026-10-23)在图组下方版心全宽,一直循环播放;
               图 15/14(2026-10-24)在视频 5 下方全屏贴边、上下紧贴,随页面
               自适应缩放(15 在上、14 在下) */
            compact: {
              heading: '短小，且精悍',
              images: [OSS + '/images/edc/pendant-3/7.jpg', OSS + '/images/edc/pendant-3/8.jpg'],
              image9: OSS + '/images/edc/pendant-3/9.jpg',
              image9Caption: '个性化定制，可自行更换不同颜色的氚管',
              images2: [OSS + '/images/edc/pendant-3/10.png', OSS + '/images/edc/pendant-3/11.png', OSS + '/images/edc/pendant-3/12.png', OSS + '/images/edc/pendant-3/13.png'],
              /* 图 10-13 与视频 5 之间的说明段(2026-11-07 用户要求):
                 居中对齐、普通字档;两行文案(pre-line 换行) */
              images2Note: '壳体表面锤纹肌理凹凸错落，有效增大手指接触摩擦力\n握持不易打滑，按压打火时手感扎实，操作更稳定可控',
              video: OSS + '/images/edc/pendant-3/5.mp4',
              /* 视频6(2026-11-18 用户要求):视频5 下方,页面宽度通栏贴边
                 (非版心);已转 H.264 crf18(5.77→3.91MB,HEVC 兼容性差) */
              video2: OSS + '/images/edc/pendant-3/6.mp4',
              /* 图 16(2026-11-11 用户要求):视频 5 下方版心宽大图,
                 上方同款大标题「最终众筹价格」(与钢笔式毛笔 trailing 同款样式) */
              image16Title: '最终众筹价格',
              image16: OSS + '/images/edc/pendant-3/16.png',
              image15: OSS + '/images/edc/pendant-3/15.png',
              image14: OSS + '/images/edc/pendant-3/14.png',
            },
            /* 2026-12-06 用户要求:补回版心右边的 Kickstarter 图,板块
               格式与其他带 KS 图卡片完全一致(四行字左、KS 图右,版心
               1400 内 80px 侧距);残影修复由 hero-img overflow:hidden
               完成,meta 自身恢复默认格式 */
            metaImage: OSS + '/images/edc/pendant-3/meta.png', metaLink: 'https://www.kickstarter.com/projects/2136210227/pyra-micro-titanium-mechanical-lighter-pendant-for-edc?ref=discover_saved_projects&category_id=28',
          },
          /* 2026-12-06 用户要求:卡片名氚管吊坠饰品 → 氚管吊坠 */
          { id: 'pendant-2', title: '氚管吊坠', image: OSS + '/images/edc/pendant-2/card.png', heroImage: OSS + '/images/edc/pendant-2/1.jpg', tagline: '氚管凝光，金工随行', year: '2026', duration: '8 周', type: '饰品设计', skills: '手绘 · 建模 · 打样', heroBg: 'dark', heroClass: 'pendant2', minimal: true, metaCenter: true, brief: '氚管与金属工艺结合的随身饰品' },
        ],
      },
      {
        id: 'knife',
        label: '刀',
        items: [
          /* 2026-12-06 用户要求:卡片名流刃 → Raya · 隐藏螺丝折刀;
             同日:首页卡片图右下角 K 小图 */
          { id: 'knife-2', title: 'Raya · 隐藏螺丝折刀', image: OSS + '/images/edc/knife-2/card-780.png', cardBadge: OSS + '/images/K.png', year: '2025', duration: '20 周', type: '刀具设计', skills: '概念 · 调研 · 建模 · 渲染 · 调试', heroBg: '#ffffff', brief: '隐藏式结构，极简外观的折叠刀具',
          /* 首图(2026-11-18 用户要求):卡片内页第一张图 000,全屏贴边,
             图底渐变溶解入下方白色区(仿擦窗机器人首图 firstFade);
             构图主体居中,不做 100svh cover 裁切(那是 --fill 专属);
             firstAspect 覆盖默认 3840/2159 防 CLS 画幅;同日用户换新图
             (1920x1080 深色实底,原 2528x1686 白底已删) */
          firstImage: OSS + '/images/edc/knife-2/000.png', firstFade: true, firstAspect: '1920 / 1080',
          /* 2026-11-18 用户要求:四行字叠在首图左下角(仿擦窗机 firstMeta);
             文字落在图底白色溶解带内,深色图上仍可读;下方独立 meta 块自动隐藏 */
          firstMeta: true,
          /* 2026-11-26 用户要求:首图右下角加 Kickstarter 链接图(钢笔式
             毛笔 2.png 副本),点击跳转众筹页 */
          firstMetaImage: OSS + '/images/edc/knife-2/kickstarter.png',
          firstMetaLink: 'https://www.kickstarter.com/projects/1682863290/raya-crystallized-tiand-m390-cutting-tool-only-the-essential?ref=discover_saved_projects&category_id=28',
          /* 2026-11-26 用户要求:电脑端四行字+Kickstarter 图移到首图
             下方(版心行,左字右图+箭头);手机端仍叠在首图内 */
          firstMetaBelow: true,
          /* 2026-11-18 用户要求:四行字改白色(深色首图,静止时无白色渐变带,
             白字直接落在深色图上;滚动溶解时文字随蒙版虚化不冲突) */
          firstMetaWhite: true,
          /* 2026-11-19 用户要求:首图点开卡片后逐渐出现(仿岩伐 heroImage
             入场动效 heroImageFadeIn 0.8s 淡入+微放大) */
          firstEnter: true,
          /* 引言半页+页面宽度大图+图下小字(2026-11-18 用户要求):首图下
             50vh 白底居中标题;图 1 页面宽度=全档通栏贴边无圆角、响应式
             缩放(用户同日明确"不是版心宽度,左右贴住页面左右");
             图下两段小字居中 */
          introTitle: '你见过一把看不见螺丝的折刀吗？',
          introImage: OSS + '/images/edc/knife-2/1.jpg',
          introCaption: ['复杂的结构、堆叠的装饰与外露的固件，常常把刀具填满。', '而繁复不等于力量，冗余的细节反而可能遮蔽了器物本身的本质。'],
          /* 第二段(2026-11-18 用户要求):上一段后空一行,同款居中 */
          introCaption2: ['繁复是选择，克制亦是。', '将所有螺丝隐藏起来，消除表面的断点，', '在极简外形之下保留完整可靠的结构。'],
          /* 图2(2026-11-18 用户要求,原 2.jpg 已被用户换成 2.png):
             页面宽度全档贴边,与图1 同款 */
          introImage2: OSS + '/images/edc/knife-2/2.png',
          /* 大标题(2026-11-18 用户要求):图2 下留白多一点,居中大标题;
             其下留白少一点接图3 */
          sectionTitle: '所有曲线都是为了人体工程而存在',
          /* 图3(2026-11-18 用户要求):页面宽度全档贴边 */
          introImage3: OSS + '/images/edc/knife-2/3.png',
          /* 视频1(2026-11-18 用户要求):图3 下方,页面宽度;已重压
             crf18 视觉无损(20.5→6.8MB),进视口自动播/离视口暂停 */
          introVideo: OSS + '/images/edc/knife-2/1.mp4',
          /* 第二标题(2026-11-18 用户要求):视频下空一点距离后居中;
             其下图4、空一点点图5,两图均页面宽度全档贴边 */
          sectionTitle2: '没有外露螺丝，如何开刀？',
          introImage4: OSS + '/images/edc/knife-2/4.png',
          introImage5: OSS + '/images/edc/knife-2/5.png',
          /* 视频2/视频3(2026-11-18 用户要求):图5 下依次排列,版心宽度;
             按常设规则 crf18 视觉无损压缩(用户要求所有视频都压) */
          introVideo2: OSS + '/images/edc/knife-2/2.mp4',
          introVideo3: OSS + '/images/edc/knife-2/3.mp4',
          /* 视频下小字(2026-11-18 用户要求):视频2 一行小字、视频3 居中
             小字描述 */
          introVideo2Caption: '开刀丝滑，一推即开，几乎没有阻滞感，出刀干脆利落。',
          introVideo3Caption: '衬锁与隐藏式半圆轨道协同配合，行程咬合紧密，带来均匀流畅、无卡滞的开合手感。',
          /* 图6/图7(2026-11-18 用户要求):视频3 下方,页面宽度全档贴边,
             两图上下黏在一起零间隙(--flush) */
          introImage6: OSS + '/images/edc/knife-2/6.png',
          introImage7: OSS + '/images/edc/knife-2/7.png',
          /* 第三标题(2026-11-18 用户要求):四分之一页居中(桌面 25vh,
             手机按常设规则缩为小间隙);其下图8 页面宽度、视频4 版心
             宽度+三行小字描述 */
          sectionTitle3: '淬砺之锋・M390',
          introImage8: OSS + '/images/edc/knife-2/8.png',
          introVideo4: OSS + '/images/edc/knife-2/4.mp4',
          introVideo4Caption: ['采用 M390 钢材打造的刀刃锋利通透，', '无论是裁切牛皮、一叠扑克牌，或是切削木料都轻松利落，', '应对多样切割场景游刃有余。'],
          /* 第四标题+图9/图10(2026-11-18 用户要求):四分之一页居中标题;
             图9/图10 均版心宽度(非页面宽度),图10 下四行小字居中 */
          sectionTitle4: '材质·色彩·表面处理',
          introImage9: OSS + '/images/edc/knife-2/9.png',
          introImage10: OSS + '/images/edc/knife-2/10.png',
          introImage10Core: true,
          introImage10Tight: true,
          introImage10Caption: ['刀刃表面处理丰富多元，除细腻喷砂、大马士革花纹之外，还有石洗工艺。', '经磨料翻滚打磨形成柔和哑光肌理，弱化划痕，自带复古质感，同时兼顾低调耐看的使用属性。'],
          /* 图11(2026-11-18 用户要求):图10 下方,版心宽度;图下三行小字
             居中 */
          introImage11: OSS + '/images/edc/knife-2/11.png',
          introImage11Core: true,
          introImage11Caption: ['蓝色钛冰花刀柄，以钛合金为基底，表面自然晕开错落冰花纹理，', '蓝色层次通透柔和，每一支纹路都是独一份。'],
          /* 图12(2026-11-18 用户要求):图11 下方,版心宽度;图下四行小字
             居中 */
          introImage12: OSS + '/images/edc/knife-2/12.jpg',
          introImage12Caption: ['CNC一体铣削成型的钛合金刀柄，经由精密数控加工雕琢出流畅利落的曲面，', '轮廓线条干净连贯，每一处过渡都严丝合缝，公差控制细腻，', '在硬朗金属质感之上兼具克制优雅的形态美感。'],
          /* 2026-12-10 用户要求:图12 下小字下方插入居中大标题
             「最终众筹价格」+橙色短横线,再下图15(版心宽度),
             图15 与下方图13 之间留一定间隙 */
          introImage15Title: '最终众筹价格',
          introImage15: OSS + '/images/edc/knife-2/15.png',
          /* 图13/图14(2026-11-18 用户要求):图12 下方,均页面宽度全档
             贴边,两图间一点点间隙(--tight) */
          introImage13: OSS + '/images/edc/knife-2/13.png',
          introImage14: OSS + '/images/edc/knife-2/14.jpg' },
          /* 2026-12-06 用户要求:卡片名影刃 → ShadowX · 影刃;
             同日:首页卡片图右下角 K 小图 */
          { id: 'knife-3', title: 'ShadowX · 影刃', image: OSS + '/images/edc/knife-3/shadowx.jpg', cardBadge: OSS + '/images/K.png', year: '2026', duration: '12 周', type: '刀具设计', skills: '概念 · 建模 · 渲染', heroBg: '#ffffff', brief: '紧凑折叠，日常随身携带的切割工具', metaImage: OSS + '/images/edc/knife-3/meta.png', metaLink: 'https://www.kickstarter.com/projects/1051046151/shadowx-gold-carbon-fiber-and-titanium-m390-edc-folding-knife?ref=discover_saved_projects&category_id=28',
          /* 首图(2026-11-22 用户要求):内页第一张图 000;四行字左下角
             (firstMeta,深色图用白色 firstMetaWhite);开屏逐渐出现
             (firstEnter,与氚管吊坠/岩伐同款 0.8s 淡入+微放大);滚动后
             图底渐隐溶解入下方白色区(firstFade,仿擦窗机器人) */
          firstImage: OSS + '/images/edc/knife-3/000.jpg', firstFade: true, firstAspect: '2752 / 1536', firstEnter: true, firstMeta: true, firstMetaWhite: true,
          /* 首图右下角 Kickstarter 链接图(2026-11-26 用户要求):图取自
             钢笔式毛笔 2.png 副本;点击跳转众筹页 */
          firstMetaImage: OSS + '/images/edc/knife-3/kickstarter.png',
          firstMetaLink: 'https://www.kickstarter.com/projects/1051046151/shadowx-gold-carbon-fiber-and-titanium-m390-edc-folding-knife?ref=discover_saved_projects&category_id=28',
          /* 2026-11-26 用户要求:电脑端四行字+Kickstarter 图移到首图
             下方(版心行,左字右图+箭头);手机端仍叠在首图内 */
          firstMetaBelow: true,
          /* 首图下四分之一页居中大标题(2026-11-22 用户要求):桌面 25vh
             留白、手机按常设规则(2026-11-18)自动缩为小间隙;用户同日
             重申"之后我说四分之一页都这样处理"。位置必须在首图正下方
             (firstHeading 渲染位),再下图1(sectionTitle 是卡片中段标题位,
             不可复用) */
          firstHeading: '随身之器，能否可以随心而变？',
          /* 大标题下一行居中正常字号标题(2026-11-22 用户要求) */
          firstHeadingSub: '如何让一把随身折刀拥有独属于你的样貌？',
          /* 图1(2026-11-22 用户要求):标题下方,页面宽度全档贴边;
             顶部渐变透明(同日用户要求,与上方白色标题区融合) */
          introImage: OSS + '/images/edc/knife-3/1.jpg',
          introTopFade: true,
          /* 图2(2026-11-22 用户要求):图1 下方,页面宽度全档贴边;
             页面左三分之一叠正常字号描述(白字,深色图) */
          introImage2: OSS + '/images/edc/knife-3/2.jpg',
          /* 左对齐三行描述(2026-11-22 用户补发;同日要求改为标题字号);
             同日改每行居中对齐,上方加更大字号小标题 */
          introImage2Title: '黄铜碎碳贴片',
          introImage2Desc: '掺杂着铜元素的碳纤维，\n光影拂过，它并非单调反射，而是鲜活起来，\n拥有普通复合材料难以复刻的独有纹理。',
          /* 卡片内页背景黑色(2026-11-22 用户要求):只影响内页,
             首页卡片底色(heroBg #ffffff)不变 */
          interiorDark: true,
          /* 图3(2026-11-22 用户要求):图2 下方,页面宽度全档贴边;
             右二分之一叠四行左对齐描述(正常字号,深色图白字) */
          introImage3: OSS + '/images/edc/knife-3/3.jpg',
          introImage3Title: '环氧树脂碎碳贴片',
          introImage3Desc: '无序排布的短切碳纤维被彩色环氧树脂包裹，经高压固化一体成型。\n色彩封存于基材内部，无需印刷、镀层修饰。\n材质轻质高强，抗冲击、不易形变，耐潮耐腐蚀。\n随机交织的纹理浑然天成，每一块贴片都拥有无法复刻的独特样貌。',
          /* 图4(2026-11-22 用户要求):图3 下方,页面宽度全档贴边;
             右二分之一居中位置放大标题+两行居中描述(与图3 同款) */
          introImage4: OSS + '/images/edc/knife-3/4.jpg',
          introImage4Title: '大马士革钛合金贴片',
          introImage4Desc: '钛马士革贴片，不经印刷蚀刻，层层钛材经扩散融合而成。\n阳极氧化唤醒独有的虹彩纹路，每一块肌理都无可复制，自带属于自己的纹理故事。',
          /* 图5(2026-11-22 用户要求):图4 下方,版心宽度左右分栏——左边
             二分之一放图、右边放与上面同款的大标题+三行居中描述 */
          splitImage: OSS + '/images/edc/knife-3/5.jpg',
          splitImageTitle: '可替换多色装饰环',
          splitImageDesc: '可换式阳极氧化装饰环提供丰富色彩选择，\n作为刀柄视觉焦点灵活切换，\n无需改动主体结构就能调整整把刀的气质。\n钛合金基底色泽稳定耐磨，不易刮花褪色，\n让每一次搭配都能塑造独属于自己的视觉语言。',
          /* 图6(2026-11-22 用户要求):分栏下方,页面宽度全档贴边;图片
             下方居中放大标题+三行小字,整体居中页面对齐 */
          introImage6: OSS + '/images/edc/knife-3/6.jpg',
          /* 2026-11-22 用户改:图6 由页面宽度改为版心宽度(文字仍在图下) */
          introImage6Core: true,
          introImage6Title: '刀柄藏光，氚管随心换',
          introImage6Note: '支持自行更换氚管，多种夜光配色随心搭配。\n刀柄搭载钛马、碳纤维贴片，质感精致，暗处自发光，\n轻松打造独属于自己的个性把玩藏品。',
          /* 四分之一页居中大标题+紧贴的英文大标题(2026-11-22 用户要求);
             渲染位必须在图6 下方——用 secondHeading(图6 文字块之后),
             sectionTitle2 是流刃的视频后中段标题位,不可复用 */
          secondHeading: '多途径快开机制',
          secondHeadingEn: 'Three ways to open,one consistent feeling.',
          /* 步骤1(2026-11-22 用户要求):居中标题「1.食指解锁」+视频1
             (版心宽度,同日用户明确;源 680x400 仅 76KB 无需压缩) */
          stepTitle1: '1.食指解锁',
          stepVideo1: OSS + '/images/edc/knife-3/1.mp4',
          /* 步骤2(2026-11-22 用户要求):居中标题「2.拇指轻弹」+视频2
             (版心宽度;66KB 无需压缩) */
          stepTitle2: '2.拇指轻弹',
          stepVideo2: OSS + '/images/edc/knife-3/2.mp4',
          /* 步骤3(2026-11-22 用户要求):居中标题「3.双手操控」+视频3
             (版心宽度;159KB 无需压缩) */
          stepTitle3: '3.双手操控',
          stepVideo3: OSS + '/images/edc/knife-3/3.mp4',
          /* 步骤4(2026-11-22 用户要求):居中标题「对称开刀设计」+视频4
             (255KB 无需压缩) */
          stepTitle4: '4.对称开刀设计',
          stepVideo4: OSS + '/images/edc/knife-3/4.mp4',
          /* 视频4 下居中小字(2026-11-22 用户要求) */
          stepVideo4Note: '左手，右手，同样的动作，同样的自信。',
          /* 图7+视频5(2026-11-22 用户要求):图7 页面宽度全档贴边;视频5
             版心宽度、圆角与上面视频同(24px)、下接描述;5.mp4 已按
             常设规则压 crf18(19.5→9.2MB) */
          introImage7: OSS + '/images/edc/knife-3/7.png',
          stepVideo5: OSS + '/images/edc/knife-3/5.mp4',
          stepVideo5Note: '刃身选用 M390 粉末不锈钢，锋芒利落、耐磨抗崩，能够长久稳定保持锐利刃口。',
          /* 图8/图9(2026-11-22 用户要求):均版心宽度;2026-11-29
             用户改:两图之间留间隙,且与「图9→视频6」间隙相等
             (都用默认图间间隙档) */
          introImage8: OSS + '/images/edc/knife-3/8.jpg',
          introImage8Core: true,
          introImage9: OSS + '/images/edc/knife-3/9.png',
          /* 视频6(2026-11-22 用户要求):图9 下方,版心宽度(圆角与上面
             视频同 24px)+下接两行居中描述;6.mp4 已按常设规则压
             crf18(6.9→4.5MB) */
          stepVideo6: OSS + '/images/edc/knife-3/6.mp4',
          /* 2026-11-29 用户要求:视频6 下方放图12(版心宽度);
             图12 上大标题「最终众筹价格」+橙色短横线(与视频6 留间隙) */
          image12Title: '最终众筹价格',
          introImage12: OSS + '/images/edc/knife-3/12.png',
          stepVideo6Note: '刀柄采用人体工学造型，顺着手掌自然曲面成型，贴合掌型、受力均匀、握持稳固不易打滑。\n在带来干脆畅快切割体验的同时，保障长时间操作的舒适与可控。',
          /* 图10/图11(2026-11-22 用户要求):视频6 下方,均页面宽度
             全档贴边,两图间零间隙贴着 */
          introImage10: OSS + '/images/edc/knife-3/10.jpg',
          introImage11: OSS + '/images/edc/knife-3/11.jpg',
          introImage11Flush: true, },
          /* 2026-12-07 用户要求:卡片名岩伐 → 岩伐 · 直刀 */
          { id: 'knife-1', title: '岩伐 · 直刀', image: OSS + '/images/edc/knife-1/card.jpg', heroImage: OSS + '/images/edc/knife-1/000.png', heroClass: 'rock', year: '2025', duration: '16 周', type: '刀具设计', skills: '概念 · 建模 · 测试', heroBg: '#ffffff', metaCenter: true, brief: '简洁线条，纯粹的功能美学表达',
            /* 2026-12-03 用户要求:四行字与首图/下方板块的距离都大一点 */
            metaAiry: true,
            /* 2026-12-03 用户要求:首图内底部大标题「利刃出鞘」;同日
               再改:拆成「利刃」(左三分之一居中)与「出鞘」(右三分之一
               居中),依次=图片→利刃→出鞘 渐次出现 */
            heroBigTitle: ['利刃', '出鞘'],
            /* 2026-12-03 用户要求:四行字下方连续故事板板块——图1(版心
               左半边,左上角外部小标题 SKETCH)→曲线→图2/图3(整体右贴
               版心右、左略超中线)→曲线→视频4(循环)→曲线→图5(版心
               全宽),一条曲线串成故事板 */
            story: {
              /* 2026-12-03 用户改:SKETCH → 草图绘制 */
              title: '草图绘制',
              image1: OSS + '/images/edc/knife-1/1.jpg',
              image2: OSS + '/images/edc/knife-1/2.png',
              /* 2026-12-03 用户要求:图2 右上角小标题;图2 居中左边
                 小标题 */
              image2Label: '模型构建',
              image2SideLabel: '刀柄和刀刃的建模',
              image3: OSS + '/images/edc/knife-1/3.png',
              /* 2026-12-03 用户要求:图3 居中左边小标题 */
              image3SideLabel: '刀鞘和夹持器的建模',
              video: OSS + '/images/edc/knife-1/4.mp4',
              /* 2026-12-03 用户要求:视频左上角小标题 */
              videoLabel: '3D打印',
              image5: OSS + '/images/edc/knife-1/5.png',
              /* 2026-12-03 用户要求:图5 右上角小标题 */
              image5Label: '工程图纸',
              /* 2026-12-03 用户要求:图5 下方图6/图7 左右排布(图6 贴版心
                 左、图7 贴版心右,均带底部阴影),各自图下居中小标题+小字 */
              image6: OSS + '/images/edc/knife-1/6.png',
              image6Title: '304钢材',
              image6Note: '304 不锈钢做直刀刀刃，防锈表现出色，韧性充足，\n能够打磨出锋利的刃口，日常使用不容易崩裂。',
              image7: OSS + '/images/edc/knife-1/7.png',
              image7Title: '握持防滑纹路',
              image7Note: '刀背防滑握持区表面带有凹凸纹理，增加指腹摩擦力，\n发力推切时不易打滑，握持稳定顺手。',
              /* 2026-12-03 用户要求:图6/图7 下方居中大标题 CMF + 图8
                 (版心宽度,不带底部阴影) */
              cmfTitle: 'CMF',
              image8: OSS + '/images/edc/knife-1/8.png',
            },
            /* 2026-12-03 用户要求:图8 下方横滚图片板块(钢笔式毛笔
               同款 FurnCarousel),依次图9-15;再下放图16(版心宽度) */
            finalImages: [
              OSS + '/images/edc/knife-1/9.jpg',
              OSS + '/images/edc/knife-1/10.jpg',
              OSS + '/images/edc/knife-1/11.jpg',
              OSS + '/images/edc/knife-1/12.jpg',
              OSS + '/images/edc/knife-1/13.png',
              OSS + '/images/edc/knife-1/14.png',
              OSS + '/images/edc/knife-1/15.jpg',
            ],
            finalImage16: OSS + '/images/edc/knife-1/16.png', },
        ],
      },
      {
        id: 'toy',
        label: '指尖玩具',
        items: [
          { id: 'toy-1', title: '陀螺灯', image: OSS + '/images/edc/toy-1/card.png', year: '2025', duration: '8 周', type: '玩具设计', skills: '概念 · 建模 · 渲染', heroBg: 'light', brief: '旋转中的光影游戏，指尖陀螺与夜灯的结合',
            /* 2026-12-03 用户要求:首图改为图000 的静态首图(firstImage
               全档贴边),往下滑时底部逐渐渐变溶解——与影刃首图同款
               firstFade 机制;首图左半边居中标题=原标语;点开卡片首图
               渐现动效(firstEnter);2026-12-03 再改:四行字放回首图
               底部外、页面居中(参考戒指卡片,不再叠图左下角) */
            firstImage: OSS + '/images/edc/toy-1/000.png',
            firstFade: true,
            firstAspect: '3840 / 2400',
            firstTitle: '旋转中的光影游戏',
            firstEnter: true,
            /* 2026-12-03 用户要求:四行字背景白色 */
            metaWhite: true,
            /* 2026-12-03 用户要求:首图下四行字下方居中大标题 */
            bigTitle: '这是一只可以把玩的陀螺手电',
            /* 2026-12-03 用户要求:四行字下居中标题「SKETCH」+图1
               (版心宽度) */
            sketchTitle: 'SKETCH',
            sketchImage: OSS + '/images/edc/toy-1/1.jpg',
            /* 2026-12-03 用户要求:图1 下面放图2(版心宽度) */
            sketchImage2: OSS + '/images/edc/toy-1/2.png',
            /* 2026-12-03 用户要求:图2 下居中大标题
               「点按按钮开启灯光效果」+视频3(版心宽度,自动循环播;
               原视频已 H.264 0.46MB,crf18 重压反而更大,按常设规则
               保留原文件) */
            lightTitle: '点按按钮开启灯光效果',
            lightVideo: OSS + '/images/edc/toy-1/3.mp4',
            /* 2026-12-03 用户要求:视频3 下面放图4(页面宽度全档贴边、
               响应式缩放) */
            lightImage: OSS + '/images/edc/toy-1/4.png',
            /* 2026-12-03 用户要求:紧接着图4 放图5(顶部紧挨图4,页面
               宽度全档贴边、响应式缩放) */
            lightImage2: OSS + '/images/edc/toy-1/5.png',
            /* 2026-12-03 用户要求:图4/图5 之间插标题「即使没电了也有
               光芒」(紧挨图5、与图4 留一点间隙);图5 下小字(黑底) */
            glowTitle: '即使没电了也有光芒',
            /* 2026-12-03 用户要求:图5 下居中大标题「CMF」
               +图6(版心宽度) */
            cmfTitle: 'CMF',
            cmfImage: OSS + '/images/edc/toy-1/6.png',
            /* 2026-12-03 用户要求:图6 下居中大标题「最终呈现」+
               横滚图片板块(与钢笔式毛笔同款:按钮/导览点/拖拽),
               依次图7/8/9/10/11/12 */
            finalTitle: '最终呈现',
            finalImages: [
              OSS + '/images/edc/toy-1/7.jpg',
              OSS + '/images/edc/toy-1/8.jpg',
              OSS + '/images/edc/toy-1/9.jpg',
              OSS + '/images/edc/toy-1/10.jpg',
              OSS + '/images/edc/toy-1/11.jpg',
              OSS + '/images/edc/toy-1/12.jpg',
            ],
            /* 2026-12-03 用户要求:横滚板块下放图13(页面宽度全档贴边、
               响应式缩放) */
            finalImage13: OSS + '/images/edc/toy-1/13.png', },
          /* 2026-12-04 用户要求:删掉首图和四行字之外的全部内容
             (research 调研板块整块删除) */
          { id: 'toy-2', title: '戒指', image: OSS + '/images/edc/toy-2/ring-789.jpg', heroVideo: OSS + '/images/edc/toy-2/hero.mp4', tagline: ['指尖微雕塑', '日常佩戴的设计表达'], year: '2026', duration: '6 周', type: '玩具设计 · 饰品设计', skills: '手绘 · 建模 · 打样', heroBg: 'dark', heroClass: 'ring', brief: '指尖上的微型雕塑，日常佩戴的设计表达',
          /* 2026-12-11 用户要求:四行字下方插入居中小标题 soon,黑色背景 */
          soonTitle: 'soon', },
        ],
      },
    ],
  },
  {
    id: 'appliances',
    label: '家电',
    subcategories: [
      {
        id: 'appliances-all',
        label: '全部',
        items: [
          { id: 'app-5', title: '擦窗机器人', image: OSS + '/images/appliances/app-5/card.png', year: '2023', duration: '12 周', type: '毕业设计', skills: '调研 · 人机工程 · CMF', heroBg: '#ffffff', brief: '智能路径规划，让高空窗面清洁变得简单安全',
          /* 2026-12-11 用户要求:首图页面左边三分之一居中大标题;
             同日:动效与空气炸锅同款——点开卡片首图先渐现,完成后标题
             再渐变出现(firstEnter 0.8s 图 + 0.9s 延迟标题) */
          firstTitle: '贴窗而行，洁净无界',
          firstTitleThird: true,
          firstEnter: true,
          /* 首图(2026-10-27 用户要求):卡片第一张图,全屏贴边(左右贴网页
             左右、无圆角);调研/设计问题/过程图直接展示,无展开按钮 */
          firstImage: OSS + '/images/appliances/app-5/1.png',
          /* 首图四行字+底部溶解(2026-11-07 用户要求,仿空气炸锅 hero):四行
             元信息(年份/周期/类型/参与)从下方灰色字板块移上首图左下角叠图
             (桌面四行、≤768 单行);首图底部滚动虚化带(heroFade 同款)——
             滚动离开时图底渐入下方白色调研区;原灰色 #d1d1d1 字板块
             (四行字所在)随之清空,图底渐变遮罩终点同步改白衔接调研区 */
          firstMeta: true,
          firstFade: true,
          /* 2026-11-26 用户要求:首图改页面宽度全档贴边、自然比例
             (去掉 100svh cover 裁切);四行字移到图片下方居中 */
          firstMetaBelow: true,
          firstMetaCenter: true,
          designQuestion: { text: '如何设计一款更安静、更安全的擦窗机？', highlights: ['更安静', '更安全'] },
          processImage: OSS + '/images/appliances/app-5/bg.png',
          /* 展开显示完整过程(2026-11-07 用户要求):bg.png 衔接处下方的
             居中箭头,点击展开背景图之后的其余内容;两张图先空着
             (空 src = 浅灰虚线占位槽),后续用户替换真实文件 */
          /* 2026-12-11 用户要求:展开后的两张图=图4/图5(版心宽度,
             槽位自带一两行间隙);同日:再下图6(页面宽度全档贴边)+
             图6 下居中小字描述 */
          processImages: [
            OSS + '/images/appliances/app-5/4.png',
            OSS + '/images/appliances/app-5/5.png',
          ],
          robotImage6: OSS + '/images/appliances/app-5/6.png',
          robotImage6Note: '外形取自树蛙足部，本款擦窗机器人以此为仿生原型完成外形与结构设计，提取蛙足舒展的三角形态与吸附特征，将仿生粘性材质融入机身接触部件。依托树蛙趾垫的粘附原理，借助柔性粘性接触面实现与玻璃表面的稳定吸附贴合，在保障行走清洁稳定性的同时，让产品造型兼具自然生物的有机美感与功能合理性，达成仿生形态、吸附结构与清洁功能的统一。',
          /* 2026-12-11 用户要求:图6 小字下放图7(页面宽度全档贴边),
             同样在展开内容里 */
          robotImage7: OSS + '/images/appliances/app-5/7.png',
          /* 2026-12-11 用户要求:展开前(展开按钮板块下方)居中大标题
             「产品结构拆解与部件组成」+图8(版心宽度) */
          robotTitle8: '产品结构拆解与部件组成',
          robotImage8: OSS + '/images/appliances/app-5/8.png',
          /* 2026-12-11 用户要求:图8 下放图9(页面宽度全档贴边),
             图内左侧三分之一垂直居中叠小字描述 */
          robotImage9: OSS + '/images/appliances/app-5/9.png',
          /* 2026-12-11 用户定稿:换行按用户格式(3 行) */
          robotImage9Note: '这款擦窗机器人与现在市面上的真空吸附擦窗机工作原理不同，\n它的吸附装置是采用仿生粘性材料加工制成，\n在避免噪音的同时，提供更强劲的吸附力。',
          /* 2026-12-11 用户要求:图9 下放图10(用户先称图11,后改口
             图10;页面宽度全档贴边,与图9 之间保留常规间隙),
             图内左侧二分之一垂直居中叠小字描述。
             注:文件夹里没有 11.png,13.png 与首图 card.png 完全相同,
             唯一未用的 10.png 即用户所指的安全绳图 */
          robotImage10: OSS + '/images/appliances/app-5/10.png',
          /* 2026-12-11 用户定稿:换行按用户格式(2 行) */
          robotImage10Note: '采用铝合金快挂式安全绳连接结构，为擦窗机器人构建\n高空作业安全冗余，有效防止意外坠落，保障使用安全。',
          /* 2026-12-11 用户要求:图10 下居中大标题+图11(版心宽度+
             底部略微阴影浮起)+图11 下居中小字描述 */
          robotTitle11: '提着走的设计，很顺手',
          robotImage11: OSS + '/images/appliances/app-5/11.png',
          /* 2026-12-11 用户定稿:两行,中间不要空行 */
          robotImage11Note: '一根编织把带，刚好贴合手掌握持的弧度，提起来柔软不勒手。\n三圆盘对称布局让重心自然落在手心，单手提走也能保持平稳，移动收纳都轻松。',
          /* 2026-12-11 用户要求:图11 小字下放图12(页面宽度全档贴边)
             +图12 下居中小字描述(两段) */
          robotImage12: OSS + '/images/appliances/app-5/12.png',
          robotImage12Note: '开机即自动规划清洁路径，智能探测实时感知窗框与边界，遇框即停、灵活转向，无需人工看管。\n强力吸附让机身牢牢贴附玻璃，配合自动吸水，从擦洗到收尾一气呵成，高层外窗也能安心交给它。',
          /* 2026-12-11 用户要求:最后放图13(页面宽度全档贴边);
             注:13.png 与首图 card.png 内容相同(收尾呼应首图) */
          robotImage13: OSS + '/images/appliances/app-5/13.png',
          research: [
            {
              insight: '室外风压威胁机身吸附安全性',
              caption: '户外作业时，强风会对机身施加侧向推力，破坏真空吸附平衡，带来高空坠落隐患；反观传统人工外窗擦拭，更存在人身失足的高危风险。',
              /* 2026-12-11 用户要求:该段改为一行字 */
              captionNowrap: true,
              images: [
                { ratio: 'wide', src: OSS + '/images/appliances/app-5/3.png' },
              ],
            },
            {
              insight: '现代擦窗机器人，现实挑战。\n真空吸附结构带来的降噪需求日益凸显。',
              caption: '居家智能清洁设备的使用愈发普及，凸显了低噪音运行对室内使用体验的重要性。',
              /* 2026-12-11 用户要求:该段改为一行字 */
              captionNowrap: true,
              images: [
                { ratio: 'wide', src: OSS + '/images/appliances/app-5/2.png' },
              ],
            },
          ],
        },
          /* 2026-12-06 用户要求:首图页面宽度、全档左右贴边(此前被
             岩伐 hero-image-box 92% 缩窄连累);同日:首图左下角的四行字
             移到首图居中正下方(去掉 metaInHero 叠图,改独立 meta 自动
             居中,与擦窗机器人同款位置) */
          /* 2026-12-11 用户要求:首图内页面左边二分之一居中位置大标题
             「厨房里的第二个灶台」,图片出现之后再渐变出现 */
          { id: 'app-1', title: 'ZENITH · 空气炸锅', image: OSS + '/images/appliances/app-1/card.png', heroImage: OSS + '/images/appliances/app-1/hero.png', heroNoPadding: true, heroFade: true, heroClass: 'airfryer', heroBigTitle: '厨房里的第二个灶台', year: '2025', duration: '3 周', type: '家电设计', skills: '调研 · 建模 · CMF', heroBg: 'light', brief: '健康烹饪与厨房美学的有机结合',
          /* 2026-12-11 用户要求:四行字下居中大标题+图1(版心宽度)+
             空一两行间隙+图2(版心宽度) */
          belowMetaTitle: '半常驻厨房设施的特点？',
          /* 2026-12-11 用户要求:该标题下橙色短横线 */
          belowMetaTitleLine: true,
          belowMetaImage: OSS + '/images/appliances/app-1/1.png',
          belowMetaImage2: OSS + '/images/appliances/app-1/2.png',
          /* 2026-12-11 用户要求:再下居中大标题「设计过程」+图3(页面
             宽度全档贴边);再下居中小标题 CMF +图4(页面宽度全档贴边) */
          designProcessTitle: '设计过程',
          designProcessImage: OSS + '/images/appliances/app-1/3.png',
          designCmfTitle: 'CMF',
          designCmfImage: OSS + '/images/appliances/app-1/4.png',
          /* 2026-12-11 用户要求:图4 下方小字描述,视觉居中对齐 */
          /* 2026-12-11 用户要求:第二段平均成两行,不要三行 */
          designCmfNote: '本空气炸锅产品以深海军蓝为主色调，搭配中性灰与炭黑构建沉稳克制的色彩体系。\n\n材质上融合哑光磨砂塑料、拉丝金属、透明高透玻璃与细腻织物肌理，辅以简约几何纹样与流畅曲面造型，\n整体偏向现代极简的工业质感，兼顾家居产品的温润感与家电的精密科技感，为产品外观配色、表面工艺与材质搭配提供视觉参照。',
          /* 2026-12-11 用户要求:CMF 小字下方空几行放图5(版心宽度),
             图5 下面居中小字描述(按用户换行);同日:图5 上方插入
             大标题「一碗两用」 */
          app5Title: '一碗两用',
          app5Image: OSS + '/images/appliances/app-1/5.png',
          app5Note: '模块化分体结构，支持大小两种规格玻璃碗适配使用。\n烹饪完成后，可直接为玻璃碗盖上配套硅胶冷藏盖，将剩余食物密封收纳至冰箱冷藏；\n下次复热时无需更换容器，仅需取下硅胶盖、替换安装主机即可启动加热，减少餐具清洗环节，\n实现 “烹饪 — 储存 — 复热” 一体化流转，简化备餐与餐后收纳流程，提升使用便捷性。',
          /* 2026-12-11 用户要求:图5 下两张图左右排布(左图9、右图8),
             上下对齐,图9 贴版心左、图8 贴版心右,两图间小间隙;同日:
             两图上下齐平(上下边都在同一水平线)——图9 等比例缩小到与
             图8 同高 */
          appPairLeft: OSS + '/images/appliances/app-1/9.jpg',
          appPairRight: OSS + '/images/appliances/app-1/8.jpg',
          appPairEqualHeight: true,
          /* 2026-12-11 用户要求:图8/图9 下居中大标题+图6(版心宽度,
             底部略微阴影视觉浮起) */
          app6Title: '隐藏式通风结构，无感热交换设计',
          app6Image: OSS + '/images/appliances/app-1/6.png',
          /* 2026-12-11 用户要求:图6 下居中大标题+图7(版心宽度);
             同日:最后放图10(页面宽度全档贴边) */
          app7Title: '圆盘分级菜单，三步完成烹饪参数设定',
          app7Image: OSS + '/images/appliances/app-1/7.png',
          app10Image: OSS + '/images/appliances/app-1/10.png', },
          /* 2026-12-06 用户要求:挂烫机/萃茶机/电煮锅卡片内背景纯白色 */
          { id: 'app-2', title: '简至 · 挂烫机', image: OSS + '/images/appliances/app-2/card.png', year: '2025', duration: '1 周', type: '家电设计', skills: '概念 · 建模 · 渲染', heroBg: '#ffffff', brief: '高效除皱，重塑衣物护理日常体验',
          /* 2026-12-11 用户要求:首图=文件夹中的图000(与擦窗机器人同款:
             全屏贴边、四行字移到图下居中、底部溶解衔接白色内容区);
             同日:四行字周期改 1 周 */
          firstImage: OSS + '/images/appliances/app-2/000.png',
          firstMeta: true,
          firstFade: true,
          firstMetaBelow: true,
          firstMetaCenter: true,
          /* 2026-12-11 用户要求:四行字下居中大标题+图1(页面宽度全档
             贴边)+图1 下居中小字描述 */
          app2Title: '一放即稳，台面上的从容感',
          app2Image: OSS + '/images/appliances/app-2/1.png',
          app2Note: '一体化底座让挂烫机随手就能稳稳立放，不用再找地方收纳，台面也更整洁。\n奶白机身搭配半透明水箱，线条圆润柔和，温润的哑光质感握在手里轻盈舒服。\n放在家里不抢眼，却自带一份安静的精致。',
          /* 2026-12-11 用户要求:图1 下紧贴着放图2(页面宽度全档贴边,
             零间隙);图2 内右侧二分之一垂直居中叠小字描述 */
          app2Image2: OSS + '/images/appliances/app-2/2.png',
          app2Note2: '大功率加热系统持续稳定供能，将水箱中的水快速雾化成细腻蒸汽，源源不断。\n聚能舱内部加压蓄力，120°C 高温蒸汽强劲喷射，瞬间穿透衣料纤维，\n深层抚平褶皱，顽固折痕也能一次熨烫平整。',
          /* 2026-12-11 用户要求:再下居中标题+图3(版心宽度)+图3 下
             居中小字描述(两行) */
          app2Title2: '一次加水，从容熨完一整身',
          app2Image3: OSS + '/images/appliances/app-2/3.jpg',
          app2Note3: '130ml 大容量透明水箱，开盖即注、水位一目了然，省去反复加水的麻烦。\n每分钟 25g 绵密蒸汽稳定输出，一次加满可持续熨烫长达 10 分钟，衬衫、外套到换季衣物都能一气呵成。',
          /* 2026-12-11 用户要求:再下居中大标题+图4(页面宽度全档贴边) */
          app2Title3: '三种低饱和配色，挑一种喜欢的生活感',
          /* 2026-12-11 用户换图:4.jpg → 4.png(同尺寸 5000×2813,alpha) */
          app2Image4: OSS + '/images/appliances/app-2/4.png',
          /* 2026-12-11 用户要求:最后放图5(页面宽度全档贴边) */
          app2Image5: OSS + '/images/appliances/app-2/5.jpg',
          },
          { id: 'app-3', title: '勒莱斯 · 萃茶机', image: OSS + '/images/appliances/app-3/card.jpg', year: '2025', duration: '1.5 周', type: '家电设计', skills: '调研 · 建模 · CMF', heroBg: '#ffffff', brief: '精准控温萃取，还原每一杯茶的本味',
          /* 2026-12-11 用户要求:首图=文件夹中的图000(与挂烫机/擦窗
             机器人同款:全屏贴边、四行字移到图下居中、底部溶解衔接
             白色内容区) */
          firstImage: OSS + '/images/appliances/app-3/000.jpg',
          firstMeta: true,
          firstFade: true,
          firstMetaBelow: true,
          firstMetaCenter: true,
          /* 2026-12-11 用户要求:四行字下居中大标题+图1(页面宽度全档
             贴边)+图1 内右侧二分之一垂直居中叠小字描述 */
          app3Title: '萃于上，归于盏 —— 自动茶饮的秩序美学',
          app3Image: OSS + '/images/appliances/app-3/1.png',
          app3Note: '奶白方润机身把煮茶与分茶收进同一套结构，上方玻璃壶智能控温萃取，\n下方公道杯静静承接，滴滤之间无需看管。黑色数显面板内置烧水、养生、\n普洱、花茶等十款茶饮模式，一键匹配水温与时间，透明壶体让茶色变化全程可见，\n把专业茶事变成日常里的简单从容。',
          /* 2026-12-11 用户要求:紧贴着图1 放图2(页面宽度全档贴边零
             间隙);图2 内左侧二分之一垂直居中叠标题+标题下居中小字 */
          app3Image2: OSS + '/images/appliances/app-3/2.png',
          app3Title2: '一键之间，茶汤分界',
          app3Note2: '轻按金属按键，茶汤便顺势而下，无需提壶、不必等待，\n一杯浓淡刚好的茶随手可得。茶水在上下腔体间自动分离，\n茶叶久泡不苦、茶汤清澈不涩，把分寸感交给机器，把从容留给自己。',
          /* 2026-12-11 用户要求:再下放图3(页面宽度全档贴边)+图3 下
             居中小字描述(两行) */
          app3Image3: OSS + '/images/appliances/app-3/3.png',
          app3Note3: '机身侧面的开合小舱内置双层置物架，茶包、散茶各归其位，随手开合就能取放，不用再翻找抽屉。\n茶叶与机器共处一体，台面少了瓶瓶罐罐，整洁之余，想喝哪款一伸手就够到。',
          /* 2026-12-11 用户要求:图3 小字下插入居中大标题+图4
             (版心宽度)+图4 下小字描述(两行) */
          app3Title4: '有容，方能从容奉茶',
          app3Image4: OSS + '/images/appliances/app-3/4.jpg',
          app3Note4: '1.2L 萃茶壶搭配 800ml 公道杯，一次煮足、多人分享也从容，不必反复加水续茶。\n底座采用 316 不锈钢，耐腐蚀、耐高温，与水接触更安心，大容量与安全感同时在线。',
          /* 2026-12-11 用户要求:再下居中大标题+大标题下小标题+图5
             (版心宽度) */
          app3Title3: '把茶色调进日常',
          app3Sub3: '莫兰迪色系里的茶席美学',
          app3Image5: OSS + '/images/appliances/app-3/5.jpg',
          },
          { id: 'app-4', title: '荣事达 · 电煮锅', image: OSS + '/images/appliances/app-4/card.png', year: '2025', duration: '2 周', type: '家电设计', skills: '概念 · 结构 · 渲染', heroBg: '#ffffff', brief: '一锅多能，小空间的全能烹饪方案',
          /* 2026-12-12 用户要求:首图=文件夹中的图000(与挂烫机/萃茶机
             同款:全屏贴边、四行字移到图下居中、底部溶解衔接白色
             内容区) */
          firstImage: OSS + '/images/appliances/app-4/000.png',
          firstMeta: true,
          firstFade: true,
          firstMetaBelow: true,
          firstMetaCenter: true,
          /* 2026-12-12 用户要求:四行字下居中大标题+图1(页面宽度全档
             贴边);图1 内右侧二分之一垂直居中叠标题+标题下小字 */
          app4Title: '机械复古 × 智能触屏',
          app4Image: OSS + '/images/appliances/app-4/1.png',
          app4TitleIn: '一旋到位，简单火候不用学',
          app4Note: '机械旋钮三档火力，转动即调、无需看说明书，老人也能轻松上手。\n无电子屏结构更耐造，旋动之间带一点复古手感，日常煮食干脆利落。',
          /* 2026-12-12 用户要求:紧贴着图1 放图2(页面宽度全档贴边零
             间隙);图2 内左侧二分之一垂直居中叠标题+标题下小字 */
          app4Image2: OSS + '/images/appliances/app-4/2.png',
          app4TitleIn2: '一屏掌控，预约四大菜式',
          app4Note2: '大尺寸数显触屏，红烧、火锅、煲汤、焖煮一键切换，火力与时间精准可调。\n支持提前预约，到家即享热饭，功能更全、操作更智能，适合追求效率的年轻厨房。',
          /* 2026-12-12 用户要求:图2 下放图3(页面宽度全档贴边)+图3 下
             居中小字描述(四行) */
          app4Image3: OSS + '/images/appliances/app-4/3.png',
          app4Note3: '加深不粘内胆让食材在锅内充分翻滚，久煮不溢、少油不粘，餐后一冲即净，省去反复刷洗的麻烦。\n双层锅体构筑隔热屏障，内层牢牢锁住热量、加热均匀，外层始终保持温和温度，双手端握也不烫手。\n一块触屏面板集成红烧、火锅、煲汤、焖煮四大菜式，火候时间一键切换，从家常小炒到围炉涮煮，\n一口锅就能从容承接一整天的厨房需求。',
          /* 2026-12-12 用户要求:图3 小字下居中大标题+图4(版心宽度);
             大标题与图4 间隙小一点(furn-oak 档) */
          app4Title4: '三种柔和，各有三餐的温度',
          app4Image4: OSS + '/images/appliances/app-4/4.png',
          /* 2026-12-12 用户要求:最后放图5(页面宽度全档贴边) */
          app4Image5: OSS + '/images/appliances/app-4/5.png',
          },
        ],
      },
    ],
  },
  {
    id: 'furniture',
    label: '家具',
    subcategories: [
      {
        id: 'furniture-all',
        label: '全部',
        items: [
          /* 2026-12-06 用户要求:首页卡片图右下角同样位置放图 s
             (宽幅,用 --wide 档宽度) */
          { id: 'furn-1', title: '可编辑家具', image: OSS + '/images/furniture/furn-1/card.png', cardBadge: OSS + '/images/s.png', cardBadgeWide: true, year: '2025', duration: '28 周', type: '家具设计', skills: '概念 · 建模 · 渲染', heroBg: '#ffffff', brief: '模块化设计，让用户参与家具的创造与演变',
          /* 首图(2026-11-19 用户要求):内页第一张图 000,开屏渐变出现
             (firstEnter,仿岩伐 heroImageFadeIn);四行字叠首图左下角,
             2026-11-22 换新图(000.png 3840×2158)并改黑字(firstMetaDark);
             滚动后图底渐隐溶解入下方白色区(firstFade,仿擦窗机器人) */
          firstImage: OSS + '/images/furniture/furn-1/000.png', firstFade: true, firstAspect: '3840 / 2158', firstEnter: true, firstMeta: true, firstMetaDark: true,
          /* 2026-12-06 用户要求:四行字从首图左下角移到首图居中的正下方
             (与擦窗机器人同款:firstMetaBelow+firstMetaCenter) */
          firstMetaBelow: true, firstMetaCenter: true,
          /* 首图左二分之一居中标题(2026-11-22 用户要求) */
          firstTitle: '上海图书馆｜公共家具定制设计',
          /* 首图下开场(2026-11-22 用户要求):居中大标题+两段小字+
             空一点间隙+第二个居中大标题 */
          furnOpeningTitle: '上海图书馆品牌展陈设计',
          furnOpeningText: ['上海图书馆作为城市级公共文化场所，本次更新需要配套适配图书馆氛围的定制化公共家具。', '区别于标准化成品家具，定制家具需要回应图书馆的空间秩序、阅览行为、不同人群（读者、自习人群、访客）的使用需求，同时兼顾长期高频使用下的耐用性、易维护性。'],
          furnOpeningTitle2Parts: ['整套设计工作由', '设制场', '团队承接。'],
          /* 标题2 下方图 111(2026-11-22 用户要求):比版心宽度再小一点 */
          furnOpeningImage: OSS + '/images/furniture/furn-1/111.png',
          /* 图111 下方居中小字(2026-11-22 用户要求):四段说明 */
          furnOpeningNote: ['【设制工作坊】是设制场开发组与玩家共创新点子的工具和方法。', '通过3-5小时的工作坊，玩家和开发组能够快速形成新的灵感，并进行最小可行性模型验证。', '之后，开发组将根据工作坊的可行性模型进行开发和设计。', '该工具的优势是利用轻量化的方式探索玩家的真实需求和获取灵感，参与和创造赋予玩家极大的自主性和成就感。'],
          /* 引言(2026-11-19 用户要求):首图下留四分之一页+居中超大字
             What？;再居大标题、居中标准字体、版心左缘小字(1+n 说明) */
          furnWhat: 'What？',
          furnTitle: '什么是可编辑家具？',
          furnStd: '可编辑家具是可以由玩家自行编辑和定义的家具。',
          furnNote: ['它的逻辑是“1+n”：设制场提供“1”，即一批预装零件和一套操作SOP（标准作业手册），', '设制玩家可以通过选择不同的预装接口、搭配不同的功能插件和皮肤样式，完成最终的“n”。', '这种“可操作性”让人们在创造家具时可以有更多的选择。'],
          /* 1+n 说明右侧配图(2026-11-19 用户要求):图1 右边贴版心右缘,
             上下与三行文字对齐;1.png 700×500 透明线稿,不挂 LQIP;
             2026-11-22 用户已换新图(同名替换) */
          furnNoteImage: OSS + '/images/furniture/furn-1/1.png',
          /* 图2(2026-11-22 用户要求):1+n 说明下方,版心宽度 */
          furnImage2: OSS + '/images/furniture/furn-1/2.png',
          /* 图2 下「1」板块(2026-11-25 用户要求):居中大标题「1」+
             居中小标题;空两行→基础盒子→图111-1(版心);空一行→
             基础盒子(翻盖版)→图222(版心) */
          furnSec1Num: '“1”',
          furnSec1Sub: '一批预装零件包含的内容',
          furnSec1T2: '基础盒子',
          furnSec1Img1: OSS + '/images/furniture/furn-1/111-1.png',
          furnSec1T3: '基础盒子（翻盖版）',
          furnSec1Img2: OSS + '/images/furniture/furn-1/222.png',
          /* 空一行→基础柜体→图333(2026-11-25 用户要求,版心宽度) */
          furnSec1T4: '基础柜体',
          furnSec1Img3: OSS + '/images/furniture/furn-1/333.png',
          /* 空两行→大标题「“N”」→空两行小标题「模块化小柜体」→图444
             →空一行大标题「模块化大柜体」→图555(2026-11-25 用户要求,
             图均版心宽度) */
          furnSec2Num: '“N”',
          /* “N”下居中小标题(2026-11-25 用户要求) */
          furnSec2Sub: '自定义组合成品',
          furnSec2T1: '模块化小柜体',
          furnSec2Img1: OSS + '/images/furniture/furn-1/444.png',
          furnSec2T2: '模块化大柜体',
          furnSec2Img2: OSS + '/images/furniture/furn-1/555.png',
          /* 图555 下四分之一页标题「橡木展柜系列」+2×2 四宫格
             (2026-11-25 用户要求):一行两张、横竖等距、左贴版心左/
             右贴版心右,依次 11/22/33/44 */
          furnOakTitle: '橡木展柜系列',
          furnOakImages: [
            OSS + '/images/furniture/furn-1/11.png',
            OSS + '/images/furniture/furn-1/22.png',
            OSS + '/images/furniture/furn-1/33.png',
            OSS + '/images/furniture/furn-1/44.png',
          ],
          /* 色彩搭配(2026-11-25 用户要求):居中标题+图666(版心宽度)+
             图下居中小字四行 */
          furnColorTitle: '色彩搭配',
          furnColorImage: OSS + '/images/furniture/furn-1/666.png',
          furnColorNote: ['这款模块化柜体采用低饱和木色基底，搭配撞色色块系统，两套配色方案灵活可调：', '第一组以深绿、橙、黄、米白、蓝组合，', '第二组替换为蓝、橙、黄、米白；色彩分区清晰，', '可根据场景切换主色调，活泼柔和，适配工坊、教学空间，兼顾秩序感与童趣。'],
          /* 图777(2026-11-25 用户要求):色彩搭配下方,页面宽度全档贴边 */
          furnImage777: OSS + '/images/furniture/furn-1/777.png',
          /* 图2-1(版心宽度)+下方小字分版心左右两半居中(2026-11-25
             用户要求) */
          furnPairImage: OSS + '/images/furniture/furn-1/2-1.png',
          furnPairLeft: ['模块化伸缩隔断构件，木饰面搭配金属框架，', '可折叠收放，能灵活围合、划分空间，可组合成廊道与半通透屏障，', '兼具隔断与休憩功能，适配可变的公共场景。'],
          furnPairRight: ['成套装配式公共家具模组，统一的金属框架与木饰面，', '包含桌椅、阶梯看台、展板、收纳模块等，可自由组合，', '满足休憩、交流、路演、展示等多元活动需求。'],
          /* 空两行→图2-2(版心宽度)+图下三行小字(2026-11-26 用户要求) */
          furnPlantImage: OSS + '/images/furniture/furn-1/2-2.png',
          furnPlantNote: ['装配式植物展仓，以金属框架搭配木饰面与透明面板组装而成，', '模块可拼接成廊道式空间，内置植物造景，形成通透的微型植物展廊，', '适合作为临时植物展示、自然体验的小型空间。'],
          /* 四分之一页标题「系列家具落地实景」+2×2 四宫格 3/4/5/6
             (2026-11-26 用户要求):左贴版心左/右贴版心右,横竖等距 */
          furnRealTitle: '系列家具落地实景',
          furnRealImages: [
            OSS + '/images/furniture/furn-1/3.jpg',
            OSS + '/images/furniture/furn-1/4.jpg',
            OSS + '/images/furniture/furn-1/5.jpg',
            OSS + '/images/furniture/furn-1/6.jpg',
          ],
          /* 四宫图下居中小字三行(2026-11-26 用户要求) */
          furnRealNote: ['这套带轮模块化家具采用可调节冲孔金属框架搭配木质台面，斜向拉杆保障结构稳定，', '统一的标准化构件可灵活组装成置物架、操作台、报刊架、花架等多种形态，', '万向轮赋予家具可移动性，简约工业质感，适配多元公共空间的灵活变换需求。'],
          /* 图7/图8 一行两张(2026-11-26 用户要求):版心宽,图7 贴版心左/
             图8 贴版心右 */
          furnRow78Images: [
            OSS + '/images/furniture/furn-1/7.jpg',
            OSS + '/images/furniture/furn-1/8.jpg',
          ],
          /* 图7/图8 下方左右两栏小字(2026-11-26 用户要求) */
          furnRow78Notes: ['左图为集成水槽与给水组件，成为可移动清洗操作台，适配工坊实操需求；', '右图为为洞洞板推拉图纸架，利用挂杆收纳图纸，方便翻阅展示，构件通用、功能可替换。'],
          /* 图9(2026-11-26 用户要求):页面宽度全档贴边 */
          furnImage9: OSS + '/images/furniture/furn-1/9.png',
          /* 图9 下第二个横滚轮播(2026-11-26 用户要求):与橡木展柜同款,
             依次图12/13/14,版心宽度 */
          furnCarousel2Images: [
            OSS + '/images/furniture/furn-1/12.jpg',
            OSS + '/images/furniture/furn-1/13.jpg',
            OSS + '/images/furniture/furn-1/14.jpg',
          ],
          /* 最后一张图123(2026-11-26 用户要求):页面宽度全档贴边 */
          furnImage123: OSS + '/images/furniture/furn-1/123.jpg' },
        ],
      },
    ],
  },
  {
    id: 'electronics',
    label: '消费电子',
    subcategories: [],
  },
]

const ITEMS_PER_PAGE = 3

function ProjectCard({ project, index, onOpen }) {
  const [imgError, setImgError] = useState(false)

  return (
    <article
      className="projects__card"
      data-id={project.id}
      style={{ animationDelay: `${index * 0.08}s` }}
      onClick={(e) => onOpen(project, e)}
    >
      <div className="projects__card-image">
        {project.image && !imgError ? (
          <img src={project.image} alt={project.title} className="projects__card-img" style={project.imageStyle} loading="lazy" decoding="async" onError={() => setImgError(true)} srcSet={getSrcSet(project.image)} sizes={SIZES.card} />
        ) : (
          <div className="projects__card-placeholder-img" />
        )}
        {/* 2026-12-06 用户要求:首页卡片图右下角的小图(K/宽幅 s) */}
        {project.cardBadge && (
          <img src={project.cardBadge} alt="" className={`projects__card-badge${project.cardBadgeWide ? ' projects__card-badge--wide' : ''}`} loading="lazy" decoding="async" srcSet={getSrcSet(project.cardBadge)} sizes={SIZES.card} />
        )}
      </div>
      <div className="projects__card-info">
        <h3 className="projects__card-title">{project.title}</h3>
        <p className="projects__card-meta">{project.year} · {project.type}</p>
        <p className="projects__card-brief">{project.brief}</p>
      </div>
    </article>
  )
}

function Projects() {
  const [activeCategory, setActiveCategory] = useState('edc')
  const [activeSub, setActiveSub] = useState('pen')
  const [expandedSubs, setExpandedSubs] = useState({})
  const [indicatorStyle, setIndicatorStyle] = useState({})
  const [subIndicatorStyle, setSubIndicatorStyle] = useState({})
  const tabsRef = useRef([])
  const subTabsRef = useRef([])
  const containerRef = useRef(null)

  // ── Lightbox ──
  const [lightbox, setLightbox] = useState(null)

  const active = CATEGORIES.find((c) => c.id === activeCategory)
  const currentSub = active?.subcategories.find((s) => s.id === activeSub)

  const updateIndicator = useCallback((refs, setter, index) => {
    const tab = refs.current[index]
    if (tab) {
      setter({
        left: tab.offsetLeft,
        width: tab.offsetWidth,
      })
    }
  }, [])

  const refreshIndicators = useCallback(() => {
    const idx = CATEGORIES.findIndex((c) => c.id === activeCategory)
    updateIndicator(tabsRef, setIndicatorStyle, idx)
    if (active?.subcategories.length > 0) {
      const subIdx = active.subcategories.findIndex((s) => s.id === activeSub)
      updateIndicator(subTabsRef, setSubIndicatorStyle, subIdx)
    }
  }, [activeCategory, activeSub, active, updateIndicator])

  useEffect(() => {
    refreshIndicators()
    const handleResize = () => refreshIndicators()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [refreshIndicators])

  // ── 滚动触发动效:分类/子分类切换会重挂作品网格,重新初始化让新卡片
  //    立即入场,已入场内容保持可见。展开箭头新增的卡片也是组子元素,
  //    同样要重新初始化绑定——否则它们被初始隐藏 CSS 压住,永远不可见。 ──
  useEffect(() => initReveal(containerRef.current), [activeCategory, activeSub, expandedSubs])

  const handleTabEnter = (index) => updateIndicator(tabsRef, setIndicatorStyle, index)
  const handleTabLeave = () => {
    const idx = CATEGORIES.findIndex((c) => c.id === activeCategory)
    updateIndicator(tabsRef, setIndicatorStyle, idx)
  }
  const handleTabClick = (categoryId) => {
    setActiveCategory(categoryId)
    const cat = CATEGORIES.find((c) => c.id === categoryId)
    if (cat?.subcategories.length > 0) {
      setActiveSub(cat.subcategories[0].id)
      setExpandedSubs({})
    }
  }

  const handleSubEnter = (index) => updateIndicator(subTabsRef, setSubIndicatorStyle, index)
  const handleSubLeave = () => {
    if (active?.subcategories.length > 0) {
      const idx = active.subcategories.findIndex((s) => s.id === activeSub)
      updateIndicator(subTabsRef, setSubIndicatorStyle, idx)
    }
  }
  const handleSubClick = (subId) => {
    setActiveSub(subId)
    setExpandedSubs((prev) => ({ ...prev, [subId]: prev[subId] || false }))
  }

  // 展开为一次性交互(2026-11-08 用户要求):点开后全部作品直接展示,
  // 不提供收起、展开态不可逆回;箭头按钮在展开后整体消失(不再有
  // 向上的箭头)
  const expandItems = (subId) => {
    setExpandedSubs((prev) => ({ ...prev, [subId]: true }))
  }

  const getVisibleItems = (sub) => {
    const isExpanded = expandedSubs[sub.id]
    if (isExpanded || sub.items.length <= ITEMS_PER_PAGE) {
      return sub.items
    }
    return sub.items.slice(0, ITEMS_PER_PAGE)
  }

  // ── Related projects: all items from the same main category ──
  const getCategoryProjects = useCallback((projectId) => {
    const cat = CATEGORIES.find((c) =>
      c.subcategories?.some((sub) =>
        sub.items.some((item) => item.id === projectId)
      )
    )
    if (!cat) return { items: [], suggestedIdx: 0 }
    const all = cat.subcategories.flatMap((sub) => sub.items)
    const currentIdx = all.findIndex(item => item.id === projectId)
    const items = all.filter(item => item.id !== projectId)
    // Center the next project after current (or last if current was last)
    const suggestedIdx = currentIdx < items.length ? currentIdx : items.length - 1
    return { items, suggestedIdx }
  }, [])

  const openLightbox = useCallback((project, e) => {
    const scrollbarW = window.innerWidth - document.documentElement.clientWidth
    // Use overflow: clip — prevents scrolling WITHOUT resetting scroll position
    document.documentElement.style.overflow = 'clip'
    document.body.style.paddingRight = `${scrollbarW}px`
    const navbar = document.querySelector('.navbar')
    if (navbar && scrollbarW > 0) {
      navbar.style.right = `${scrollbarW}px`
    }

    const { items: relatedProjects, suggestedIdx: relatedCenterIdx } = getCategoryProjects(project.id)
    setLightbox({ project, relatedProjects, relatedCenterIdx })
  }, [getCategoryProjects])

  // Navigate to a recommended project from the carousel
  const navigateLightbox = useCallback((project) => {
    const { items: relatedProjects, suggestedIdx: relatedCenterIdx } = getCategoryProjects(project.id)
    setLightbox({ project, relatedProjects, relatedCenterIdx })

    // Switch homepage behind the lightbox so it's ready on close
    let found = false
    for (const cat of CATEGORIES) {
      for (const sub of (cat.subcategories || [])) {
        if (sub.items.some((item) => item.id === project.id)) {
          setActiveCategory(cat.id)
          setActiveSub(sub.id)
          if (sub.items.length > ITEMS_PER_PAGE) {
            setExpandedSubs((prev) => ({ ...prev, [sub.id]: true }))
          }
          found = true
          break
        }
      }
      if (found) break
    }

    // Scroll to the card behind the lightbox
    setTimeout(() => {
      const card = document.querySelector(`.projects__card[data-id="${project.id}"]`)
      if (card) {
        card.scrollIntoView({ behavior: 'instant', block: 'center' })
      }
    }, 100)
  }, [getCategoryProjects])

  const closeLightbox = useCallback(() => {
    document.documentElement.style.overflow = ''
    document.body.style.paddingRight = ''
    const navbar = document.querySelector('.navbar')
    if (navbar) navbar.style.right = ''

    setLightbox(null)
  }, [])

  return (
    <section id="projects" className="projects" ref={containerRef}>
      <div className="projects__inner">
        <div className="projects__header">
          <span className="projects__section-label" data-reveal="left">Selected Projects</span>
        </div>

        {/* Main Category Tabs */}
        <nav className="projects__tabs" data-reveal>
          <div
            className="projects__tabs-indicator"
            style={{
              transform: `translateX(${indicatorStyle.left || 0}px)`,
              width: `${indicatorStyle.width || 0}px`,
            }}
          />
          {CATEGORIES.map((cat, i) => (
            <button
              key={cat.id}
              ref={(el) => (tabsRef.current[i] = el)}
              className={`projects__tab${
                activeCategory === cat.id ? ' projects__tab--active' : ''
              }`}
              onClick={() => handleTabClick(cat.id)}
              onMouseEnter={() => handleTabEnter(i)}
              onMouseLeave={handleTabLeave}
            >
              {cat.label}
            </button>
          ))}
        </nav>

        {/* Sub-category Tabs */}
        {active && active.subcategories.length > 0 && (
          <>
            <div className="projects__tabs-separator" />
            <nav className="projects__subtabs" data-reveal>
              <div
                className="projects__subtabs-indicator"
                style={{
                  transform: `translateX(${subIndicatorStyle.left || 0}px)`,
                  width: `${subIndicatorStyle.width || 0}px`,
                }}
              />
              {active.subcategories.map((sub, i) => (
                <button
                  key={sub.id}
                  ref={(el) => (subTabsRef.current[i] = el)}
                  className={`projects__subtab${
                    activeSub === sub.id ? ' projects__subtab--active' : ''
                  }`}
                  onClick={() => handleSubClick(sub.id)}
                  onMouseEnter={() => handleSubEnter(i)}
                  onMouseLeave={handleSubLeave}
                >
                  {sub.label}
                </button>
              ))}
            </nav>
          </>
        )}

        {/* Works */}
        <div className="projects__works" key={`${activeCategory}-${activeSub}`}>
          {active && active.subcategories.length > 0 && currentSub ? (
            <>
              <div className="projects__subgroup-items" data-reveal-group>
                {getVisibleItems(currentSub).map((item, i) => (
                  <ProjectCard key={item.id} project={item} index={i} onOpen={openLightbox} />
                ))}
              </div>

              {/* 一次性展开(2026-11-08 用户要求):展开后箭头整体消失,
                  无收起、无向上箭头 */}
              {currentSub.items.length > ITEMS_PER_PAGE && !expandedSubs[currentSub.id] && (
                <button
                  className="projects__expand"
                  onClick={() => expandItems(currentSub.id)}
                  aria-label="展开全部作品"
                >
                  <span className="projects__expand-arrow" />
                </button>
              )}
            </>
          ) : (
            <div className="projects__empty" data-reveal>
              <p>更多作品即将上线</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Lightbox ── */}
      {lightbox && (
        <Lightbox
          project={lightbox.project}
          relatedProjects={lightbox.relatedProjects}
          relatedCenterIdx={lightbox.relatedCenterIdx}
          onNavigate={navigateLightbox}
          onClose={closeLightbox}
        />
      )}
    </section>
  )
}

export default Projects
