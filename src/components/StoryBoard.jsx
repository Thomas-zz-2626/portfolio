import { useEffect, useRef, useState } from 'react'
import { getSrcSet, getLqip, getAspect, SIZES } from '../imageSrc'
import './StoryBoard.css'

// ── 故事板连续板块(2026-12-03 岩伐用户要求) ──
// 版心内:图1 占左半边(左贴版心左、右贴版心中线,左上角外部小标题
// SKETCH);图2/图3 左右并排为整体(右贴版心右、左略超版心中线,
// 中间一条小缝);视频4 循环播放;图5 版心全宽。
// 一条连续曲线把这些块串起来:图1 底中→右下→图2/3 顶中(穿过其
// 后)→左下→视频4(穿过后)→版心中线→图5 顶中。曲线为绝对定位
// SVG,按各块实测几何动态计算(ResizeObserver 响应式),画在内容
// 之下(z-index),形似故事板串线。
// 静态无滚动动效(背景固定规则);视频复用 lightbox__intro-video
// 类,进视口自动循环播、离视口暂停;reduced-motion 不自动播。

const lqStyle = (src) => {
  const l = getLqip(src)
  return l ? { backgroundImage: `url("${l}")` } : undefined
}
const markLoaded = (e) => e.currentTarget.classList.add('is-loaded')
const loadedRef = (n) => { if (n && n.complete) n.classList.add('is-loaded') }

export default function StoryBoard({ story }) {
  const secRef = useRef(null)
  const fig1Ref = useRef(null)
  const row2Ref = useRef(null)
  const fig2Ref = useRef(null)
  const fig3Ref = useRef(null)
  const vidRef = useRef(null)
  const fig5Ref = useRef(null)
  const [d, setD] = useState('')

  useEffect(() => {
    const sec = secRef.current
    if (!sec) return
    const update = () => {
      const sb = sec.getBoundingClientRect()
      if (sb.width === 0) return
      // 锚点(相对 section 左上角)
      const pt = (el, cx, cy) => {
        if (!el) return null
        const r = el.getBoundingClientRect()
        return { x: r.left - sb.left + r.width * cx, y: r.top - sb.top + r.height * cy }
      }
      const a = pt(fig1Ref.current, 0.5, 1) // 图1 底中
      const b = pt(row2Ref.current, 0.5, 0) // 图2/3 顶中
      const b2 = pt(fig2Ref.current, 0.5, 1) // 图2 底中(藏于图后)
      const c3 = pt(fig3Ref.current, 0.5, 0) // 图3 顶中(藏于图后)
      const c = pt(row2Ref.current, 0.5, 1) // 图2/3 底中
      const e = pt(vidRef.current, 0.5, 1) // 视频4 底中
      const f = pt(fig5Ref.current, 0.5, 0) // 图5 顶中
      if (!a || !b || !b2 || !c3 || !c || !e || !f) return
      // 图2/3 顶中与底中之间、视频顶中与底中之间走直线(藏于块后)
      const dd = pt(vidRef.current, 0.5, 0) // 视频4 顶中
      const mid = Math.max(40, (f.y - e.y) * 0.45) // 往版心中线过渡的控点幅度
      const bend = Math.max(50, (b.y - a.y) * 0.5)
      const path = [
        `M ${a.x.toFixed(1)} ${a.y.toFixed(1)}`,
        // 图1 底中:先往下走一段再拐弯往右下到图2/3 顶中(2026-12-03
        // 用户改:上下跨度大一点,不急着拐)
        `C ${(a.x + bend * 0.1).toFixed(1)} ${(a.y + bend * 0.85).toFixed(1)}, ${(b.x - bend * 0.65).toFixed(1)} ${(b.y - bend * 0.5).toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`,
        // 直线穿过图2(藏于图后);图2/图3 之间的小缝不画线(2026-12-03
        // 用户要求),在图3 顶部重新起笔穿过图3
        `L ${b2.x.toFixed(1)} ${b2.y.toFixed(1)}`,
        `M ${c3.x.toFixed(1)} ${c3.y.toFixed(1)}`,
        `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`,
        // 图2/3 底中:先往下走一点,再拐弯往左下到视频4 顶中
        `C ${(c.x - bend * 0.15).toFixed(1)} ${(c.y + bend * 0.6).toFixed(1)}, ${(dd.x + bend * 0.6).toFixed(1)} ${(dd.y - bend * 0.45).toFixed(1)}, ${dd.x.toFixed(1)} ${dd.y.toFixed(1)}`,
        `L ${e.x.toFixed(1)} ${e.y.toFixed(1)}`,
        // 视频4 底中:先往下走一点,再拐向版心中线到图5 顶中
        `C ${(e.x + mid * 0.15).toFixed(1)} ${(e.y + mid * 0.6).toFixed(1)}, ${(f.x - mid * 0.6).toFixed(1)} ${(f.y - mid * 0.45).toFixed(1)}, ${f.x.toFixed(1)} ${f.y.toFixed(1)}`,
      ].join(' ')
      setD(path)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(sec)
    window.addEventListener('resize', update)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <section className="storyboard" ref={secRef}>
      <svg className="storyboard__line" aria-hidden="true">
        <path d={d} />
      </svg>
      <div className="storyboard__inner">
        {/* 图1:版心左半边,SKETCH 小标题在图片外部左上角 */}
        <figure className="storyboard__fig storyboard__fig--1" ref={fig1Ref}>
          <span className="storyboard__label">{story.title}</span>
          <img
            src={story.image1}
            alt=""
            className="lqip-img storyboard__img"
            style={{ ...lqStyle(story.image1), aspectRatio: getAspect(story.image1) }}
            loading="lazy"
            decoding="async"
            onLoad={markLoaded}
            onError={markLoaded}
            ref={loadedRef}
            srcSet={getSrcSet(story.image1)}
            sizes={SIZES.half}
          />
        </figure>
        {/* 图2/图3:整体右贴版心右、左略超版心中线,中间一条小缝 */}
        <div className="storyboard__row2" ref={row2Ref}>
          <figure className="storyboard__fig storyboard__fig--2" ref={fig2Ref}>
            {story.image2Label && (
              <span className="storyboard__label storyboard__label--right">{story.image2Label}</span>
            )}
            {story.image2SideLabel && (
              <span className="storyboard__label storyboard__label--side">{story.image2SideLabel}</span>
            )}
            <img
              src={story.image2}
              alt=""
              className="lqip-img storyboard__img"
              style={{ ...lqStyle(story.image2), aspectRatio: getAspect(story.image2) }}
              loading="lazy"
              decoding="async"
              onLoad={markLoaded}
              onError={markLoaded}
              ref={loadedRef}
              srcSet={getSrcSet(story.image2)}
              sizes={SIZES.half}
            />
          </figure>
          <figure className="storyboard__fig storyboard__fig--3" ref={fig3Ref}>
            {story.image3SideLabel && (
              <span className="storyboard__label storyboard__label--side">{story.image3SideLabel}</span>
            )}
            <img
              src={story.image3}
              alt=""
              className="lqip-img storyboard__img"
              style={{ ...lqStyle(story.image3), aspectRatio: getAspect(story.image3) }}
              loading="lazy"
              decoding="async"
              onLoad={markLoaded}
              onError={markLoaded}
              ref={loadedRef}
              srcSet={getSrcSet(story.image3)}
              sizes={SIZES.half}
            />
          </figure>
        </div>
        {/* 视频4:循环播放(进视口自动播、离视口暂停) */}
        <figure className="storyboard__fig storyboard__fig--video" ref={vidRef}>
          {story.videoLabel && (
            <span className="storyboard__label">{story.videoLabel}</span>
          )}
          <video
            className="lightbox__intro-video storyboard__video"
            src={story.video}
            muted
            loop
            playsInline
            preload="metadata"
          />
        </figure>
        {/* 图5:版心全宽 */}
        <figure className="storyboard__fig storyboard__fig--5" ref={fig5Ref}>
          {story.image5Label && (
            <span className="storyboard__label storyboard__label--right">{story.image5Label}</span>
          )}
          <img
            src={story.image5}
            alt=""
            className="lqip-img storyboard__img"
            style={{ ...lqStyle(story.image5), aspectRatio: getAspect(story.image5) }}
            loading="lazy"
            decoding="async"
            onLoad={markLoaded}
            onError={markLoaded}
            ref={loadedRef}
            srcSet={getSrcSet(story.image5)}
            sizes={SIZES.board}
          />
        </figure>
        {/* 图6/图7(2026-12-03 用户要求):左右排布,图6 贴版心左、图7 贴
            版心右,均带底部阴影;各自图下居中小标题+小字 */}
        {(story.image6 || story.image7) && (
          <div className="storyboard__pair">
            {story.image6 && (
              <figure className="storyboard__fig storyboard__fig--pair">
                <img
                  src={story.image6}
                  alt=""
                  className="lqip-img storyboard__img"
                  style={{ ...lqStyle(story.image6), aspectRatio: getAspect(story.image6) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(story.image6)}
                  sizes={SIZES.half}
                />
                <figcaption className="storyboard__cap">
                  {story.image6Title && <span className="storyboard__cap-title">{story.image6Title}</span>}
                  {story.image6Note && <span className="storyboard__cap-note">{story.image6Note}</span>}
                </figcaption>
              </figure>
            )}
            {story.image7 && (
              <figure className="storyboard__fig storyboard__fig--pair">
                <img
                  src={story.image7}
                  alt=""
                  className="lqip-img storyboard__img"
                  style={{ ...lqStyle(story.image7), aspectRatio: getAspect(story.image7) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(story.image7)}
                  sizes={SIZES.half}
                />
                <figcaption className="storyboard__cap">
                  {story.image7Title && <span className="storyboard__cap-title">{story.image7Title}</span>}
                  {story.image7Note && <span className="storyboard__cap-note">{story.image7Note}</span>}
                </figcaption>
              </figure>
            )}
          </div>
        )}
        {/* 图6/图7 下方居中大标题 CMF(2026-12-03 用户要求);
           同日:大标题下加橙色短横线(全站同款 accent) */}
        {story.cmfTitle && (
          <h2 className="storyboard__heading">
            <span className="lightbox__intro-title-accent">{story.cmfTitle}</span>
          </h2>
        )}
        {/* 图8(2026-12-03 用户要求):版心宽度,不带底部阴影 */}
        {story.image8 && (
          <figure className="storyboard__fig storyboard__fig--8">
            <img
              src={story.image8}
              alt=""
              className="lqip-img storyboard__img"
              style={{ ...lqStyle(story.image8), aspectRatio: getAspect(story.image8) }}
              loading="lazy"
              decoding="async"
              onLoad={markLoaded}
              onError={markLoaded}
              ref={loadedRef}
              srcSet={getSrcSet(story.image8)}
              sizes={SIZES.board}
            />
          </figure>
        )}
      </div>
    </section>
  )
}
