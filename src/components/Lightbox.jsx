import { useState, useRef, useEffect, useCallback, Fragment } from 'react'
import './Lightbox.css'
import { getSrcSet, getLqip, getAspect, SIZES } from '../imageSrc'
import Narrative from './Narrative'
import Pest from './Pest'
import DemandReading from './DemandReading'
import CmfSteps from './CmfSteps'
import RelatedCarousel from './RelatedCarousel'
import FinalStack from './FinalStack'
import StoryBoard from './StoryBoard'
import ScrollWordReveal from './ScrollWordReveal'
import { initReveal } from '../scrollReveal'
import BrightnessCharts from './BrightnessCharts'

// Split a sentence into segments, wrapping the highlighted words in a span
const highlightWords = (text, words) => {
  if (!words || words.length === 0) return text
  const pattern = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const parts = text.split(new RegExp(`(${pattern})`))
  return parts.map((part, i) =>
    words.includes(part) ? (
      <span key={i} className="lightbox__goal-accent">{part}</span>
    ) : (
      part
    )
  )
}

// 元信息四行(年份/周期/类型/参与)——叠图变体(空气炸锅 hero、擦窗机
// 首图)与独立板块共用;≤768px 由 CSS 切换为单行
const MetaRows = ({ project }) => (
  <div className="lightbox__meta-rows">
    <div className="lightbox__meta-row">
      <span className="lightbox__meta-label">年份</span>
      <span className="lightbox__meta-value">{project.year}</span>
    </div>
    <div className="lightbox__meta-row">
      <span className="lightbox__meta-label">周期</span>
      <span className="lightbox__meta-value">{project.duration}</span>
    </div>
    <div className="lightbox__meta-row">
      <span className="lightbox__meta-label">类型</span>
      <span className="lightbox__meta-value">{project.type}</span>
    </div>
    <div className="lightbox__meta-row">
      <span className="lightbox__meta-label">参与</span>
      <span className="lightbox__meta-value">{project.skills}</span>
    </div>
  </div>
)

// ── 底部溶解(hero 与首图共用,2026-11-07 首图复用):滚动离开时板块
//    底部开启虚化带,内容随滚动渐入下一板块底色——跟手效果,非入场
//    动效;reduced-motion 下调用方直接跳过(不挂监听)。返回清理函数。 ──
const startBottomDissolve = (scrollEl, sectionEl, maskEl, fadeVar) => {
  // 开带前必须先滚过这段距离(静止时零蒙版,主体完全清晰)
  const START_SHARE = 0.1
  // 虚化带从开带到最深所需的滚动量
  const RAMP_SHARE = 0.75
  // 带高下限 180px——保证淡出边缘柔和,不会出现刀切边
  const MIN_BAND = 180
  // 带高上限:视口高的一半
  const MAX_SHARE = 0.5

  let current = 0
  let target = 0
  let raf = null

  const measure = () => {
    const vh = window.innerHeight
    const start = vh * START_SHARE
    // At rest nothing is masked at all: the image has to read razor-sharp on
    // load, so the dissolve does not exist until the reader scrolls past it.
    if (scrollEl.scrollTop <= start) {
      target = 0
      return
    }
    const max = vh * MAX_SHARE
    const q = Math.min((scrollEl.scrollTop - start) / (vh * RAMP_SHARE), 1)
    // The band opens straight to its 180px floor — the damped follower eases
    // that step — then deepens with an ease-out. It is never narrower than
    // the floor, so the fade edge is never knife-cut.
    target = MIN_BAND + (max - MIN_BAND) * (1 - (1 - q) * (1 - q))
  }

  const paint = (h) => {
    sectionEl.style.setProperty(fadeVar, `${h.toFixed(1)}px`)
    sectionEl.classList.toggle('is-dissolving', h > 0.5)
  }

  const tick = () => {
    current += (target - current) * 0.12 // damped follow — the "缓动"
    if (Math.abs(target - current) < 0.3) {
      current = target
      paint(current)
      raf = null
      return
    }
    paint(current)
    raf = requestAnimationFrame(tick)
  }

  const handleScroll = () => {
    measure()
    if (raf === null) raf = requestAnimationFrame(tick)
  }

  measure()
  current = target
  paint(current)
  scrollEl.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('resize', handleScroll)

  return () => {
    scrollEl.removeEventListener('scroll', handleScroll)
    window.removeEventListener('resize', handleScroll)
    if (raf !== null) cancelAnimationFrame(raf)
    sectionEl.style.removeProperty(fadeVar)
    sectionEl.classList.remove('is-dissolving')
  }
}

// LQIP 占位:加载中显示低清模糊底图(lqip-img CSS),载入后淡入原图。
// 原图文件本身不变,最终视觉与之前完全一致。
const lqStyle = (src) => {
  const l = getLqip(src)
  return l ? { backgroundImage: `url("${l}")` } : undefined
}
const markLoaded = (e) => e.currentTarget.classList.add('is-loaded')
const loadedRef = (n) => { if (n && n.complete) n.classList.add('is-loaded') }

// ── 横滚轮播组件(2026-11-25/26 可编辑家具):每张图版心宽度,主图居中、
//    右侧半露预览下一张(两侧等宽露出);下方左右按钮按一次切一张;鼠标
//    按住左右拖拽滑动切换(松手吸附最近一张);触屏用原生滑动+同款按钮;
//    挂载 key 含卡片 id,换卡重挂载自动回第一张 ──
function FurnCarousel({ images }) {
  const trackRef = useRef(null)
  const [pos, setPos] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef(null)
  /* 程序化平滑滚动期间锁住 pos(滚动回调不再按 scrollLeft 反推),
     否则往右切换时点在动画 90% 处才变橙(往左 50% 变),左右不对称 */
  const animLock = useRef(false)
  const firstOffset = () => {
    const track = trackRef.current
    return track && track.children.length ? track.children[0].offsetLeft : 0
  }
  const stepW = () => {
    const track = trackRef.current
    if (!track || !track.children.length) return 0
    const slides = track.children
    return slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : slides[0].offsetWidth
  }
  const smooth = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  /* 居中滚动目标(2026-11-26 用户要求:每次滑动后都有一张图精确居中) */
  const centerLeft = (track, idx) => track.children[idx].offsetLeft - firstOffset()
  const go = (dir) => {
    const track = trackRef.current
    if (!track) return
    const n = track.children.length
    if (!n) return
    const step = stepW() || 1
    const cur = Math.round((track.scrollLeft - firstOffset()) / step)
    const next = Math.min(Math.max(cur + dir, 0), n - 1)
    if (next === cur) return
    animLock.current = true
    track.scrollTo({ left: centerLeft(track, next), behavior: smooth() })
    setPos(next)
  }
  const snapTo = (idx) => {
    const track = trackRef.current
    if (!track) return
    const n = track.children.length
    const t = Math.min(Math.max(idx, 0), n - 1)
    animLock.current = true
    track.scrollTo({ left: centerLeft(track, t), behavior: smooth() })
    setPos(t)
  }
  /* 兜底:任何滚动(触控板/惯性等)结束后若未精确居中,吸附回最近一张 */
  const onScrollEnd = () => {
    if (dragRef.current) return
    animLock.current = false
    const track = trackRef.current
    if (!track) return
    const step = stepW()
    if (!step) return
    const idx = Math.min(Math.max(Math.round((track.scrollLeft - firstOffset()) / step), 0), track.children.length - 1)
    const target = centerLeft(track, idx)
    if (Math.abs(track.scrollLeft - target) > 2) {
      track.scrollTo({ left: target, behavior: smooth() })
    }
    setPos(idx)
  }
  const onScroll = () => {
    /* 程序化滚动中不回写 pos——点(及按钮禁用态)在 go/snapTo 时已
       即时更新;用户手动滚动(拖拽/触屏/滚轮)时仍按 scrollLeft 反推 */
    if (animLock.current) return
    const track = trackRef.current
    if (!track) return
    const step = stepW()
    if (!step) return
    setPos(Math.min(Math.max(Math.round((track.scrollLeft - firstOffset()) / step), 0), track.children.length - 1))
  }
  /* 鼠标拖拽(2026-11-26 用户要求):滑动一小段(超过阈值,约 48-120px
     随图宽自适应)即视为有切换趋势,立刻自动吸附切到下一张——不必
     全程拖着图走;每次拖拽只切一张;触屏不拦截,保留原生滑动 */
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse') return
    const track = trackRef.current
    /* 若程序化平滑滚动还在进行,按住即中断,避免两段动画打架 */
    if (animLock.current) {
      track.scrollTo({ left: track.scrollLeft, behavior: 'auto' })
      animLock.current = false
    }
    dragRef.current = { startX: e.clientX, startLeft: track.scrollLeft, committed: false }
    setDragging(true)
    try { track.setPointerCapture(e.pointerId) } catch { /* noop */ }
  }
  const onPointerMove = (e) => {
    const d = dragRef.current
    if (!d || d.committed) return
    const threshold = Math.max(48, Math.min(120, stepW() * 0.08))
    const dx = e.clientX - d.startX
    if (Math.abs(dx) < threshold) return
    d.committed = true
    setDragging(false)
    go(dx < 0 ? 1 : -1)
  }
  const endDrag = (e) => {
    const d = dragRef.current
    if (!d) return
    dragRef.current = null
    setDragging(false)
    try { trackRef.current.releasePointerCapture(e.pointerId) } catch { /* noop */ }
  }
  return (
    <div className="lightbox__furn-carousel">
      <div
        className={`lightbox__furn-track${dragging ? ' lightbox__furn-track--dragging' : ''}`}
        ref={trackRef}
        onScroll={onScroll}
        onScrollEnd={onScrollEnd}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {images.map((src, i) => (
          <img
            key={i}
            src={src}
            alt=""
            draggable={false}
            className="lqip-img lightbox__furn-slide"
            style={{ ...lqStyle(src), aspectRatio: getAspect(src) }}
            loading="eager"
            decoding="async"
            onLoad={markLoaded}
            onError={markLoaded}
            ref={loadedRef}
            srcSet={getSrcSet(src)}
            sizes={SIZES.board}
          />
        ))}
      </div>
      <div className="lightbox__furn-arrows">
        <button
          type="button"
          className="lightbox__furn-arrow"
          aria-label="上一张"
          onClick={() => go(-1)}
          disabled={pos <= 0}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        {/* 导览点(2026-11-26 用户要求):与首页个人简介面板同款,
            当前张变橙色;可点击直达对应图 */}
        <div className="lightbox__furn-dots">
          {images.map((src, i) => (
            <button
              key={i}
              type="button"
              className={`lightbox__furn-dot${i === pos ? ' lightbox__furn-dot--active' : ''}`}
              onClick={() => snapTo(i)}
              aria-label={`第 ${i + 1} 张`}
            />
          ))}
        </div>
        <button
          type="button"
          className="lightbox__furn-arrow"
          aria-label="下一张"
          onClick={() => go(1)}
          disabled={pos >= images.length - 1}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </div>
  )
}

// 视频首帧落画:metadata 载入后 seek 到 0.001s,强制解码并绘制第一帧。
// 海报文件缺失/过期时视频也不会黑屏(即时首帧仍由 posterFor 的海报负责)。
const paintFirstFrame = (e) => {
  const v = e.currentTarget
  if (!v.paused) return
  try { v.currentTime = 0.001 } catch { /* noop */ }
}

// 视频海报:<同名>-poster.jpg(poster-extract 提取的首帧),避免整段 preload
const posterFor = (src) => (src ? src.replace(/\.(mp4|webm)$/i, '-poster.jpg') : undefined)

function Lightbox({ project, relatedProjects, relatedCenterIdx, onNavigate, onClose }) {
  const [videoEnded, setVideoEnded] = useState(false)
  const [visible, setVisible] = useState(false)
  const [closing, setClosing] = useState(false)
  const contentRef = useRef(null)
  const scrollRef = useRef(null)
  const videoRef = useRef(null)
  // 氚管灯:文字一旦显示(播完/兜底/出错)就锁定,移动端点击播放不再把它藏回去
  const heroTextLocked = useRef(false)

  // ── Mobile (<640px): 2026-11-26 用户要求改为与桌面一致——点进卡片
  //    即静音自动播放,播完一次停在最后一帧(去掉了原来的海报+播放按钮);
  //    仍保留 isMobile 供其他逻辑(懒加载 rootMargin 等)使用 ──
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 640)
  // 光视频板块:reduced-motion 时不自动循环播放(动效规范 v1:关闭无限循环)
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  // 展开显示完整过程(2026-11-07 用户要求):bg.png 衔接处下方的居中箭头,
  // 点击一次性展开其后的两张图(占位待替换);现有内容不收起;
  // 切换卡片时重置收起态
  const [processExpanded, setProcessExpanded] = useState(false)
  useEffect(() => { setProcessExpanded(false) }, [project.id])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const rmq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => {
      setIsMobile(mq.matches)
      setReducedMotion(rmq.matches)
    }
    onChange()
    mq.addEventListener('change', onChange)
    rmq.addEventListener('change', onChange)
    return () => {
      mq.removeEventListener('change', onChange)
      rmq.removeEventListener('change', onChange)
    }
  }, [])

  // 手机端自动播放兜底(2026-11-26 用户要求):部分浏览器属性 autoplay
  // 不生效时,开卡后主动 play()(muted+playsInline,不会被打断)
  useEffect(() => {
    if (!isMobile || !project.heroVideo) return
    const t = setTimeout(() => {
      const v = videoRef.current
      if (v) {
        const p = v.play()
        if (p) p.catch(() => {})
      }
    }, 250)
    return () => clearTimeout(t)
  }, [project.id, isMobile, project.heroVideo])

  // ── Related carousel ──
  const projects = relatedProjects || []
  const N = projects.length

  // Reset video state and scroll when project changes
  useEffect(() => {
    heroTextLocked.current = false
    setVideoEnded(false)
    // Scroll to top after React commits the new DOM
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0
      }
    })
  }, [project.id, projects])

  const handleNavigate = (item) => {
    // Reduced motion: swap the project directly, no opacity fade
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (contentRef.current) {
        contentRef.current.style.opacity = ''
        contentRef.current.style.transition = ''
        contentRef.current.style.backgroundColor = item.heroBg === 'light' ? '#f5f5f3' : '#000000'
      }
      onNavigate(item)
      return
    }

    // Instantly hide
    if (contentRef.current) {
      contentRef.current.style.opacity = '0'
      contentRef.current.style.transition = 'none'
    }

    // Swap project data
    onNavigate(item)

    // Update hero background color
    const newHeroBg = item.heroBg === 'light' ? '#f5f5f3' : '#000000'
    if (contentRef.current) {
      contentRef.current.style.backgroundColor = newHeroBg
    }

    // Force browser to paint the hidden state, then fade in
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (contentRef.current) {
          contentRef.current.style.transition = 'opacity 0.4s ease'
          contentRef.current.style.opacity = '1'
          // Clean up inline styles after transition completes
          setTimeout(() => {
            if (contentRef.current) {
              contentRef.current.style.opacity = ''
              contentRef.current.style.transition = ''
            }
          }, 420)
        }
      })
    })
  }

  // interiorDark(2026-11-22 影刃用户要求"卡片内背景黑色"):只影响卡片
  //   内页(首图/标题块/大图/hero 全部黑底),首页卡片底色(heroBg 数据)
  //   保持不变
  const isLight = project.interiorDark ? false : project.heroBg !== 'dark'
  const heroBg = project.interiorDark
    ? '#000000'
    : project.heroBg && project.heroBg.startsWith('#')
      ? project.heroBg
      : isLight ? '#f5f5f3' : '#000000'
  const heroRef = useRef(null)
  const firstRef = useRef(null)
  const didFirstPlay = useRef(false)

  // ── IntersectionObserver: reset video when hero leaves viewport, replay when it returns ──
  useEffect(() => {
    const hero = heroRef.current
    if (!hero || !project.heroVideo) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Hero came back into view — play from beginning
            if (didFirstPlay.current && videoRef.current) {
              heroTextLocked.current = false
              videoRef.current.currentTime = 0
              const p = videoRef.current.play()
              if (p) p.catch(() => {})
              setVideoEnded(false)
            }
            didFirstPlay.current = true
          } else {
            // Hero left viewport — silently reset to frame 1
            if (didFirstPlay.current && videoRef.current) {
              heroTextLocked.current = false
              videoRef.current.currentTime = 0
              videoRef.current.pause()
              setVideoEnded(false)
            }
          }
        })
      },
      { threshold: 0.1 }
    )

    observer.observe(hero)
    return () => observer.disconnect()
  }, [project.id, project.heroVideo])

  // ── 引言视频(2026-11-18 流刃):进视口自动播、离视口暂停(IO 0.5);
  //    reduced-motion 不自动播(与全站视频行为一致)。视频2/3 加入后
  //    (2026-11-18)改为查滚动根下所有 .lightbox__intro-video 统一观察 ──
  useEffect(() => {
    if (!project.introVideo && !project.introVideo2 && !project.introVideo3 && !project.introVideo4 && !project.stepVideo1 && !project.stepVideo2 && !project.stepVideo3 && !project.stepVideo4 && !project.stepVideo5 && !project.stepVideo6 && !project.lightVideo && !project.story?.video) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const root = scrollRef.current
    if (!root) return
    const vids = [...root.querySelectorAll('.lightbox__intro-video')]
    if (!vids.length) return
    const observers = vids.map((v) => {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const p = v.play()
              if (p) p.catch(() => {})
            } else {
              v.pause()
            }
          })
        },
        { threshold: 0.5 }
      )
      observer.observe(v)
      return observer
    })
    return () => observers.forEach((o) => o.disconnect())
  }, [project.id, project.introVideo, project.introVideo2, project.introVideo3, project.introVideo4, project.stepVideo1, project.stepVideo2, project.stepVideo3, project.stepVideo4, project.stepVideo5, project.stepVideo6, project.lightVideo, project.story?.video])

  // ── 滚动触发进场动效(2026-11-22 影刃用户要求):卡片内引言区全部内容
  //    (标题/文字/图片/视频块)滚入视口时淡入上移,一次性触发(向上回滚
  //    不重播);IO root=滚动容器,阈值 12%+底部 -8% 提前线;
  //    reduced-motion 跳过(内容直接可见);无 JS 时无隐藏类=直显 ──
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const root = scrollRef.current
    if (!root) return
    const sel = [
      // 透明无背景容器:整体入场只带动内容,不涉及背景移动
      '.lightbox__intro-split',
      '.lightbox__intro-below',
      '.lightbox__intro-step',
      '.lightbox__intro-step-note',
      '.lightbox__furn-grid',
      // 横滚轮播只动画图片轨道,下方按钮/导览点静止
      '.lightbox__furn-carousel .lightbox__furn-track',
      // 文字与图片本身(2026-11-29 用户规则:全局背景固定、加载即定,
      // 滚动触发动效只适用于图片文字;带白色背景的板块容器一律
      // 不再整体入场,改由其内部文字/图片各自入场)
      '.lightbox__intro-title',
      '.lightbox__intro-sub',
      '.lightbox__intro-en',
      '.lightbox__intro-caption',
      // 页面宽度全档贴边图不再参与滚动触发动效(2026-12-11 用户要求:
      // 全站页面宽度图片无加载动效、预加载直显)
      '.lightbox__furn-what',
      '.lightbox__furn-title',
      '.lightbox__furn-std',
      '.lightbox__furn-noterow',
      '.lightbox__furn-opening-text',
      '.lightbox__furn-opening-title2',
      '.lightbox__furn-opening-fig',
      '.lightbox__furn-opening-note',
      '.lightbox__furn-num',
      '.lightbox__furn-sub',
      '.lightbox__furn-section-fig',
      '.lightbox__furn-pair-cols',
      '.lightbox__product-sub',
      '.lightbox__product-fig',
      '.lightbox__product-pair-fig',
      '.lightbox__product0-fig',
    ].join(', ')
    const targets = [...root.querySelectorAll(sel)]
    if (!targets.length) return
    targets.forEach((el) => el.classList.add('lightbox__reveal'))
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed')
            io.unobserve(entry.target)
          }
        })
      },
      { root, threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    )
    targets.forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      targets.forEach((el) => el.classList.remove('lightbox__reveal', 'is-revealed'))
    }
  }, [project.id])

  // ── 氚管灯:顶部文字只在视频完整播完后淡入(opacity 0→1,800ms,
  //    纯 CSS opacity,不触发重排)。容错:error 立即显示;连续 3s 无
  //    加载/播放进度(卡住、加载失败、等待点击等)自动兜底显示,
  //    文字永远不会卡在不可见。videoEnded 翻转时重跑:重播后重新武装。──
  useEffect(() => {
    if (!project.heroTextAfterVideo) return
    const v = videoRef.current
    if (!v || videoEnded) return

    const show = () => {
      heroTextLocked.current = true
      setVideoEnded(true)
    }
    let timer = null
    // 有进度 = 健康:计时器不断重置,正常播放的视频只走 ended 路径
    const arm = () => {
      clearTimeout(timer)
      timer = setTimeout(show, 3000)
    }
    const onError = () => {
      clearTimeout(timer)
      show()
    }
    arm()
    v.addEventListener('timeupdate', arm)
    v.addEventListener('progress', arm)
    v.addEventListener('error', onError)
    return () => {
      clearTimeout(timer)
      v.removeEventListener('timeupdate', arm)
      v.removeEventListener('progress', arm)
      v.removeEventListener('error', onError)
    }
  }, [project.id, project.heroTextAfterVideo, videoEnded])

  // ── Showcase videos: preload="metadata" + 海报占位,文件本身直到接近
  //    视口才加载(data-src 懒加载),播放仍限定在视口中心带 —— 只有
  //    中心带内离屏幕中心最近的唯一一条在播,其余全部暂停。──
  useEffect(() => {
    const scrollEl = scrollRef.current
    if (!scrollEl) return

    const videos = [...scrollEl.querySelectorAll('.lightbox__showcase video')]
    if (videos.length === 0) return

    // Which videos currently overlap the center band of the viewport.
    const inBand = new Map(videos.map((v) => [v, false]))
    let currentBest = null

    // Let exactly one video run: the band member whose center sits closest
    // to the viewport center. Everyone else pauses. No-op unless the
    // winner changed since last call.
    const sync = () => {
      let best = null
      let bestD = Infinity
      for (const [v, on] of inBand) {
        if (!on) continue
        const r = v.getBoundingClientRect()
        const d = Math.abs(r.top + r.height / 2 - window.innerHeight / 2)
        if (d < bestD) { bestD = d; best = v }
      }
      if (best === currentBest) return
      currentBest = best
      videos.forEach((v) => {
        if (v === best) {
          const p = v.play()
          if (p) p.catch(() => {})
        } else {
          v.pause()
        }
      })
    }

    const bandObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => inBand.set(entry.target, entry.isIntersecting))
        sync()
      },
      // Shrink the viewport to the middle ~16% band: a video is "on stage"
      // only while its box overlaps that band, i.e. while the video sits at
      // the center of the screen.
      { rootMargin: '-42% 0px -42% 0px', threshold: 0 }
    )
    videos.forEach((v) => bandObserver.observe(v))

    // 懒加载:video 只有 data-src、没有 src,接近视口才把 src 挂上。
    // 桌面 150% 余量提前起载;手机只留 50%(移动数据省流,进视口才下载)。
    const lazyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const v = entry.target
          const src = v.getAttribute('data-src')
          if (src) {
            v.removeAttribute('data-src')
            v.src = src
            // 若此时已在中心带内,等可播后立刻补一次同步
            v.addEventListener('canplay', sync, { once: true })
            sync()
          }
          lazyObserver.unobserve(v)
        })
      },
      { rootMargin: isMobile ? '50% 0px 50% 0px' : '150% 0px 150% 0px', threshold: 0 }
    )
    videos.forEach((v) => { if (v.hasAttribute('data-src')) lazyObserver.observe(v) })

    return () => { bandObserver.disconnect(); lazyObserver.disconnect() }
  }, [project.id, isMobile])

  // ── 滚动触发动效(统一系统):灯箱滚动容器是 .lightbox__scroll ──
  // 项目切换会重挂部分区块,按 project.id 重新初始化;已入场内容保持可见。
  useEffect(() => {
    const el = scrollRef.current
    return el ? initReveal(el, { scroller: '.lightbox__scroll' }) : undefined
  }, [project.id])

  // ── Open: trigger CSS transition after mount ──
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setVisible(true)
      // Set content to fullscreen
      if (contentRef.current) {
        contentRef.current.style.left = '0'
        contentRef.current.style.top = '0'
        contentRef.current.style.width = `${window.innerWidth}px`
        contentRef.current.style.height = `${window.innerHeight}px`
        contentRef.current.style.borderRadius = '0'
        contentRef.current.style.backgroundColor = heroBg
      }
    })
    return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Browser / system back button support ──
  const closingRef = useRef(false)

  useEffect(() => {
    // Push a history entry so the back button can close the lightbox
    window.history.pushState({ lightbox: true }, '')

    const handlePopState = () => {
      if (closingRef.current) return
      closingRef.current = true
      setClosing(true)
      setTimeout(() => {
        onClose()
      }, 420)
    }

    window.addEventListener('popstate', handlePopState)
    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Close: go back in history (triggers popstate → actually closes) ──
  const handleClose = useCallback(() => {
    if (closingRef.current) return
    window.history.back()
  }, [])

  // ── Escape key ──
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleClose])

  // ── Window resize ──
  useEffect(() => {
    const handleResize = () => {
      if (contentRef.current && !closing) {
        contentRef.current.style.width = `${window.innerWidth}px`
        contentRef.current.style.height = `${window.innerHeight}px`
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [closing])

  // ── Hero bottom dissolve — deepens as the hero scrolls away ──
  useEffect(() => {
    const scrollEl = scrollRef.current
    const hero = heroRef.current
    if (!scrollEl || !hero || !project.heroFade) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const maskEl = hero.querySelector('.lightbox__hero-img')
    if (!maskEl) return
    return startBottomDissolve(scrollEl, hero, maskEl, '--hero-fade-h')
  }, [project.id, project.heroFade])

  // ── 首图底部溶解(2026-11-07 用户要求,仿空气炸锅 heroFade):同上,
  //    作用于卡片首图——滚动离开时图底+四行字一起虚化渐入下方板块色 ──
  useEffect(() => {
    const scrollEl = scrollRef.current
    const first = firstRef.current
    if (!scrollEl || !first || !project.firstFade) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const maskEl = first.querySelector('.lightbox__first-media')
    if (!maskEl) return
    return startBottomDissolve(scrollEl, first, maskEl, '--first-fade-h')
  }, [project.id, project.firstFade])

  return (
    <div className={`lightbox${visible ? ' lightbox--visible' : ''}${closing ? ' lightbox--closing' : ''}`}>
      {/* Backdrop */}
      <div className="lightbox__backdrop" onClick={handleClose} />

      {/* Fixed close button — outside content to avoid overflow clipping */}
      <button
        type="button"
        className="lightbox__close"
        onClick={handleClose}
        aria-label="关闭"
      >
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <line x1="7" y1="7" x2="21" y2="21" />
          <line x1="21" y1="7" x2="7" y2="21" />
        </svg>
      </button>

      {/* Animated container */}
      <div className="lightbox__content" ref={contentRef}>
        {/* Scrollable interior */}
        <div className="lightbox__scroll" ref={scrollRef}>
          {/* ── 首图(2026-10-27 用户要求):卡片最顶部第一张图,全屏贴边(左右贴
              网页左右、无圆角,画幅 3840/2159 防 CLS)。2026-11-07 追加(仿空气
              炸锅 hero):四行元信息叠在左下角 + 底部滚动溶解(firstMeta/
              firstFade,见下)。其下直接是调研/设计问题/过程图,全部直接
              展示,不设展开按钮(按钮方案已否决)。 ── */}
          {project.firstImage && (
            <section ref={firstRef} className={`lightbox__first${project.firstFade ? ' lightbox__first--fade' : ''}${project.firstFill ? ' lightbox__first--fill' : ''}${project.firstMetaWhite ? ' lightbox__first--meta-white' : ''}${project.firstMetaDark ? ' lightbox__first--meta-dark' : ''}${project.firstEnter ? ' lightbox__first--enter' : ''}${project.interiorDark ? ' lightbox__first--fade-dark' : ''}${project.firstMetaBelow ? ' lightbox__first--below' : ''}`} style={project.firstAspect ? { '--first-ar': project.firstAspect } : undefined}>
              {/* 溶解蒙版容器:包住图+四行字,滚动离开时一起虚化(仿空气炸锅
                  heroFade);静态渐变遮罩与四行字都在其内,文字在遮罩之上
                  (遮罩 DOM 在前) */}
              <div className="lightbox__first-media">
                <figure className="lightbox__first-figure">
                  <img
                    src={project.firstImage}
                    alt=""
                    className="lqip-img"
                    style={lqStyle(project.firstImage)}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.firstImage)}
                    sizes={SIZES.full}
                  />
                </figure>
                {/* 首图左二分之一居中标题(2026-11-22 可编辑家具用户要求):
                   叠在首图上、占左半宽、横竖居中;随首图溶解一起滚走;
                   2026-12-11 擦窗机器人:左三分之一(firstTitleThird) */}
                {project.firstTitle && (
                  <div className={`lightbox__first-title${project.firstTitleThird ? ' lightbox__first-title--third' : ''}`} aria-hidden="true">
                    {project.firstTitle}
                  </div>
                )}
                {/* 图底垂直渐变遮罩(2026-10-27 用户要求):透明 → 白色
                    rgba(255,255,255,1) 100%,融合区域桌面 120-160px 长过渡,
                    渐变终点与下方白色调研区完全一致,无缝无分界线(2026-11-07
                    起:四行字移上首图、灰色字板块取消,终点由灰 209 改白);
                    纯静态,主体保持清晰,只在图底边缘淡出。 */}
                <div className="lightbox__first-fade" aria-hidden="true" />
                {/* 首图四行字(2026-11-07 用户要求,仿空气炸锅 hero):左下角
                    叠在首图上,桌面四行/≤768 单行;首屏直显,不参与滚动触发。
                    2026-11-08 用户要求:首图比视口高(≥16:9 宽视口图自然高
                    超屏)时四行字仍钉在第一屏左下角、不随图底掉到折叠线
                    以下——外包一层高 0 的 sticky 钉针(见 CSS),图底升到
                    视口底后随图一起滚走、随溶解带一起虚化 */}
                {project.firstMeta && (
                  <div className="lightbox__first-meta-pin">
                    <div className="lightbox__meta lightbox__meta--overlay lightbox__meta--overlay-inline">
                      <MetaRows project={project} />
                      <div className="lightbox__meta-line">
                        <span>{project.year}</span>
                        <span>{project.duration}</span>
                        <span>{project.type}</span>
                        <span>{project.skills}</span>
                      </div>
                    </div>
                  </div>
                )}
                {/* 首图右下角 Kickstarter 链接图(2026-11-26 用户要求,流刃/
                   影刃):点击跳转对应众筹页;随首图溶解一起滚走 */}
                {project.firstMetaImage && (
                  <a
                    href={project.firstMetaLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="lightbox__first-ks"
                    aria-label="Kickstarter 项目页面"
                  >
                    <img src={project.firstMetaImage} alt="" decoding="async" srcSet={getSrcSet(project.firstMetaImage)} sizes={SIZES.meta} />
                    <svg className="lightbox__first-ks-arrow" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 6 15 12 9 18" />
                    </svg>
                  </a>
                )}
              </div>
            </section>
          )}

          {/* 首图下四行字+Kickstarter 图(2026-11-26 用户要求,电脑端):
             版心行、四行字贴版心左、图片等比例贴版心右+右侧箭头
             (复用 standalone meta 同款箭头);手机端仍叠在首图内 */}
          {project.firstMetaBelow && (
            <div className={`lightbox__meta${project.firstMetaImage ? ' lightbox__meta--with-image' : ''}${(project.firstMetaCenter || !project.firstMetaImage) ? ' lightbox__meta--center' : ''} lightbox__first-below-meta${project.interiorDark ? ' lightbox__first-below-meta--dark' : ''}`}>
              <div className="lightbox__meta-content">
                <MetaRows project={project} />
                {project.firstMetaImage && (
                  <div className="lightbox__meta-image">
                    <a href={project.firstMetaLink} target="_blank" rel="noopener noreferrer" className="lightbox__meta-image-link">
                      <img src={project.firstMetaImage} alt="" decoding="async" srcSet={getSrcSet(project.firstMetaImage)} sizes={SIZES.meta} />
                      <svg className="lightbox__meta-image-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 6 15 12 9 18" />
                      </svg>
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── 首图正下方四分之一页居中标题(2026-11-22 影刃用户要求):
             与 sectionTitle(卡片中段标题)样式同档,但渲染位在首图之后、
             其余引言内容之前;桌面 25vh/手机按常设规则缩为小间隙 ── */}
          {project.firstHeading && (
            <section className={`lightbox__intro-heading${project.interiorDark ? ' lightbox__intro-heading--dark' : ''}`}>
              <h2 className="lightbox__intro-title">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.firstHeading}</span>
              </h2>
              {project.firstHeadingSub && (
                <p className="lightbox__intro-sub">{project.firstHeadingSub}</p>
              )}
            </section>
          )}

          {/* ── 首图下开场(2026-11-22 可编辑家具用户要求):居中大标题+
             两段小字+空一点间隙+第二个居中大标题 ── */}
          {project.furnOpeningTitle && (
            <section className="lightbox__furn-opening">
              <h2 className="lightbox__intro-title">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.furnOpeningTitle}</span>
              </h2>
              {project.furnOpeningText && (
                <div className="lightbox__furn-opening-text">
                  {project.furnOpeningText.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              )}
              {project.furnOpeningTitle2Parts ? (
                /* 中间段「设制场」下方橙色横线(2026-11-22 用户要求) */
                <h2 className="lightbox__furn-opening-title2">
                  {project.furnOpeningTitle2Parts.map((part, i) =>
                    i === 1 ? (
                      <span key={i} className="lightbox__accent-line">{part}</span>
                    ) : (
                      part
                    )
                  )}
                </h2>
              ) : project.furnOpeningTitle2 && (
                <h2 className="lightbox__furn-opening-title2">{project.furnOpeningTitle2}</h2>
              )}
              {/* 标题2 下方图 111(2026-11-22 用户要求):比版心宽度再小
                 一点(1200 封顶),透明图不挂 LQIP */}
              {project.furnOpeningImage && (
                <figure className="lightbox__furn-opening-fig">
                  <img
                    src={project.furnOpeningImage}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.furnOpeningImage), aspectRatio: getAspect(project.furnOpeningImage) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.furnOpeningImage)}
                    sizes={SIZES.half}
                  />
                </figure>
              )}
              {/* 图111 下方居中小字(2026-11-22 用户要求) */}
              {project.furnOpeningNote && (
                <div className="lightbox__furn-opening-note">
                  {project.furnOpeningNote.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ── 可编辑家具引言(2026-11-19 用户要求):首图下四分之一页留白
              +居中超大字 What？+居大标题+居中标准字体+版心左缘小字;
             手机按常设规则(大留白标题)缩为小间隙 ── */}
          {project.furnWhat && (
            <section className="lightbox__furn-intro">
              <h2 className="lightbox__furn-what">{project.furnWhat}</h2>
              {project.furnTitle && (
                <h3 className="lightbox__furn-title">
                  {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                  <span className="lightbox__intro-title-accent">{project.furnTitle}</span>
                </h3>
              )}
              {project.furnStd && <p className="lightbox__furn-std">{project.furnStd}</p>}
              {project.furnNote && (
                <div className="lightbox__furn-noterow">
                  <p className="lightbox__furn-note">
                    {project.furnNote.map((line, i) => (
                      <span key={i}>{line}</span>
                    ))}
                  </p>
                  {project.furnNoteImage && (
                    <img
                      className="lightbox__furn-note-img"
                      src={project.furnNoteImage}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                </div>
              )}
            </section>
          )}

          {/* 图2(2026-11-22 可编辑家具用户要求):1+n 说明下方,版心宽度
             (min(1400,vw−48) 居中+圆角 8px) */}
          {project.furnImage2 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--core">
              <img
                src={project.furnImage2}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.furnImage2), aspectRatio: getAspect(project.furnImage2) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.furnImage2)}
                sizes={SIZES.board}
              />
            </figure>
          )}

          {/* 「1」板块(2026-11-25 可编辑家具用户要求):图2 下居中大标题
             「1」+居中小标题;空两行→基础盒子→图111-1(版心,贴着标题);
             空一行→基础盒子(翻盖版)→图222(版心) */}
          {project.furnSec1Num && (
            <section className="lightbox__furn-section">
              <h2 className="lightbox__furn-num">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.furnSec1Num}</span>
              </h2>
              {project.furnSec1Sub && (
                <p className="lightbox__furn-sub">{project.furnSec1Sub}</p>
              )}
              {project.furnSec1T2 && (
                <p className="lightbox__furn-sub lightbox__furn-sub--gap2">{project.furnSec1T2}</p>
              )}
              {project.furnSec1Img1 && (
                <figure className="lightbox__furn-section-fig">
                  <img
                    src={project.furnSec1Img1}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.furnSec1Img1), aspectRatio: getAspect(project.furnSec1Img1) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.furnSec1Img1)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
              {project.furnSec1T3 && (
                <p className="lightbox__furn-sub lightbox__furn-sub--gap1">{project.furnSec1T3}</p>
              )}
              {project.furnSec1Img2 && (
                <figure className="lightbox__furn-section-fig">
                  <img
                    src={project.furnSec1Img2}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.furnSec1Img2), aspectRatio: getAspect(project.furnSec1Img2) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.furnSec1Img2)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
              {project.furnSec1T4 && (
                <p className="lightbox__furn-sub lightbox__furn-sub--gap1">{project.furnSec1T4}</p>
              )}
              {project.furnSec1Img3 && (
                <figure className="lightbox__furn-section-fig">
                  <img
                    src={project.furnSec1Img3}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.furnSec1Img3), aspectRatio: getAspect(project.furnSec1Img3) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.furnSec1Img3)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
              {/* 「N」段(2026-11-25 用户要求):空两行→大标题“N”→空两行
                 小标题「模块化小柜体」→图444→空一行大标题「模块化大
                 柜体」→图555(图均版心宽度) */}
              {project.furnSec2Num && (
                <h2 className="lightbox__furn-num lightbox__furn-num--gap2">
                  {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                  <span className="lightbox__intro-title-accent">{project.furnSec2Num}</span>
                </h2>
              )}
              {/* “N”下居中小标题(2026-11-25 用户要求);模块化小柜体
                 保持空两行(--gap2) */}
              {project.furnSec2Sub && (
                <p className="lightbox__furn-sub">{project.furnSec2Sub}</p>
              )}
              {project.furnSec2T1 && (
                <p className="lightbox__furn-sub lightbox__furn-sub--gap2">{project.furnSec2T1}</p>
              )}
              {project.furnSec2Img1 && (
                <figure className="lightbox__furn-section-fig">
                  <img
                    src={project.furnSec2Img1}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.furnSec2Img1), aspectRatio: getAspect(project.furnSec2Img1) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.furnSec2Img1)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
              {project.furnSec2T2 && (
                /* 2026-11-25 用户改:与模块化小柜体同字号(小标题档) */
                <p className="lightbox__furn-sub lightbox__furn-sub--gap1">{project.furnSec2T2}</p>
              )}
              {project.furnSec2Img2 && (
                <figure className="lightbox__furn-section-fig">
                  <img
                    src={project.furnSec2Img2}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.furnSec2Img2), aspectRatio: getAspect(project.furnSec2Img2) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.furnSec2Img2)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
            </section>
          )}

          {/* 图555 下四分之一页标题+四宫格(2026-11-25 可编辑家具用户
             要求):标题复用 25vh 大留白标题(手机按常设规则缩为小间隙);
             2×2 网格横竖等距、左贴版心左/右贴版心右 */}
          {project.furnOakTitle && (
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.furnOakTitle}</span>
              </h2>
            </section>
          )}
          {/* 橡木展柜横滚轮播(2026-11-25 用户要求):桌面每张图=版心宽度
             横向排列,下方左右按钮按一次切一张;手机自适应(版心随屏缩、
             原生滑动+同款按钮);key 换卡重挂载回第一张 */}
          {project.furnOakImages && (
            <FurnCarousel key={`oak-${project.id}`} images={project.furnOakImages} />
          )}

          {/* 色彩搭配(2026-11-25 用户要求):居中标题(小标题档)+图666
             (版心宽度)+图下居中小字四行 */}
          {project.furnColorTitle && (
            <section className="lightbox__furn-colors">
              <h2 className="lightbox__furn-sub">{project.furnColorTitle}</h2>
              {project.furnColorImage && (
                <figure className="lightbox__furn-section-fig">
                  <img
                    src={project.furnColorImage}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.furnColorImage), aspectRatio: getAspect(project.furnColorImage) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.furnColorImage)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
              {project.furnColorNote && (
                <div className="lightbox__furn-opening-note">
                  {project.furnColorNote.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 图777(2026-11-25 用户要求):色彩搭配下方,页面宽度全档贴边
             (常设规则:全档通栏贴边+无圆角) */}
          {project.furnImage777 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.furnImage777}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.furnImage777), aspectRatio: getAspect(project.furnImage777) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.furnImage777)}
                sizes={SIZES.full}
              />
            </figure>
          )}

          {/* 图2-1(版心宽度)+下方小字分版心左右两半居中(2026-11-25
             用户要求);手机两栏堆叠 */}
          {project.furnPairImage && (
            <section className="lightbox__furn-pair">
              <figure className="lightbox__furn-section-fig">
                <img
                  src={project.furnPairImage}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.furnPairImage), aspectRatio: getAspect(project.furnPairImage) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.furnPairImage)}
                  sizes={SIZES.board}
                />
              </figure>
              <div className="lightbox__furn-pair-cols">
                <div className="lightbox__furn-pair-col">
                  {project.furnPairLeft.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
                <div className="lightbox__furn-pair-col">
                  {project.furnPairRight.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* 空两行→图2-2(版心宽度)+图下三行小字(2026-11-26 用户要求);
             上接 pair 板块自带下边距即"空两行" */}
          {project.furnPlantImage && (
            <section className="lightbox__furn-plant">
              <figure className="lightbox__furn-section-fig">
                <img
                  src={project.furnPlantImage}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.furnPlantImage), aspectRatio: getAspect(project.furnPlantImage) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.furnPlantImage)}
                  sizes={SIZES.board}
                />
              </figure>
              {project.furnPlantNote && (
                <div className="lightbox__furn-opening-note">
                  {project.furnPlantNote.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 四分之一页标题+四宫格(2026-11-26 用户要求):标题复用 25vh
             大留白标题(手机按常设规则缩为小间隙);2×2 网格横竖等距、
             左贴版心左/右贴版心右 */}
          {project.furnRealTitle && (
            <section className="lightbox__intro-heading lightbox__furn-real-heading">
              <h2 className="lightbox__intro-title">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.furnRealTitle}</span>
              </h2>
            </section>
          )}
          {project.furnRealImages && (
            <div className="lightbox__furn-grid lightbox__furn-grid--tight">
              {project.furnRealImages.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(src), aspectRatio: getAspect(src) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(src)}
                  sizes={SIZES.half}
                />
              ))}
            </div>
          )}

          {/* 四宫图下居中小字三行(2026-11-26 用户要求);间隙由四宫格
             自带下边距提供 */}
          {project.furnRealNote && (
            <section className="lightbox__furn-real-note">
              <div className="lightbox__furn-opening-note">
                {project.furnRealNote.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </section>
          )}

          {/* 图7/图8 一行两张(2026-11-26 用户要求):复用四宫格样式
             (版心宽、横竖同 gap、贴版心左右缘) */}
          {project.furnRow78Images && (
            <div className="lightbox__furn-grid lightbox__furn-grid--even">
              {project.furnRow78Images.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt=""
                  className="lqip-img"
                  style={lqStyle(src)}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(src)}
                  sizes={SIZES.half}
                />
              ))}
            </div>
          )}

          {/* 图7/图8 下方左右两栏小字(2026-11-26 用户要求):复用左右
             两半文案样式,上隙由四宫格自带下边距提供 */}
          {project.furnRow78Notes && (
            <section className="lightbox__furn-pair lightbox__furn-pair--tight">
              <div className="lightbox__furn-pair-cols">
                {project.furnRow78Notes.map((line, i) => (
                  <div className="lightbox__furn-pair-col" key={i}>
                    <p>{line}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 图9(2026-11-26 用户要求):页面宽度全档贴边(常设规则:
             全档通栏贴边+无圆角) */}
          {project.furnImage9 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.furnImage9}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.furnImage9), aspectRatio: getAspect(project.furnImage9) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.furnImage9)}
                sizes={SIZES.full}
              />
            </figure>
          )}

          {/* 图9 下第二个横滚轮播(2026-11-26 用户要求):与橡木展柜同款,
             依次图12/13/14,版心宽度;与图9 留一点间隙(--spaced) */}
          {project.furnCarousel2Images && (
            <div className="lightbox__furn-carousel--spaced">
              <FurnCarousel key={`car2-${project.id}`} images={project.furnCarousel2Images} />
            </div>
          )}

          {/* 最后一张图123(2026-11-26 用户要求):页面宽度全档贴边
             (常设规则:全档通栏贴边+无圆角) */}
          {project.furnImage123 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.furnImage123}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.furnImage123), aspectRatio: getAspect(project.furnImage123) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.furnImage123)}
                sizes={SIZES.full}
              />
            </figure>
          )}

          {/* ── 引言半页 + 页面宽度大图(2026-11-18 流刃用户要求):首图下
              50vh 白底居中标题(introTitle);其下图 1 页面宽度常设规则
              (≤767 贴边无圆角/≥768 版心 min(1400,vw−48) 圆角 8px);
              图下两段小字居中(2-1 caption 同款) ── */}
          {project.introTitle && (
            <section className="lightbox__intro">
              <h2 className="lightbox__intro-title">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.introTitle}</span>
              </h2>
            </section>
          )}
          {project.introImage && (
            <figure className={`lightbox__intro-figure${project.introTopFade ? ' lightbox__intro-figure--topfade' : ''}${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage), aspectRatio: getAspect(project.introImage) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage)}
                sizes={SIZES.full}
              />
              {project.introCaption && (
                <figcaption className="lightbox__intro-caption">
                  {project.introCaption.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                  {/* 第二段(2026-11-18 用户要求):上一段后空一行(1.9em=一行高) */}
                  {project.introCaption2 && (
                    <div className="lightbox__intro-caption2">
                      {project.introCaption2.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                  )}
                </figcaption>
              )}
            </figure>
          )}
          {/* 图2(2026-11-18 用户要求):页面宽度全档贴边,与图1 同款;与上图
             间距 clamp(24px,4vh,48px) */}
          {project.introImage2 && (
            <figure className={`lightbox__intro-figure${project.introImage2Desc ? ' lightbox__intro-figure--desc' : ''}${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage2}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage2), aspectRatio: getAspect(project.introImage2) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage2)}
                sizes={SIZES.full}
              />
              {project.introImage2Desc && (
                <figcaption className="lightbox__intro-desc-left">
                  {project.introImage2Title && (
                    <span className="lightbox__intro-desc-title">{project.introImage2Title}</span>
                  )}
                  {project.introImage2Desc}
                </figcaption>
              )}
            </figure>
          )}
          {/* 大标题(2026-11-18 用户要求):图2 下留白多一点、其下留白少一点,
             居中大标题(与引言标题同档) */}
          {project.sectionTitle && (
            <section className="lightbox__intro-heading">
              <h2 className="lightbox__intro-title">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.sectionTitle}</span>
              </h2>
            </section>
          )}
          {/* 图3(2026-11-18 用户要求):页面宽度全档贴边,与图1/图2 同款;
             2026-11-22 影刃:右二分之一叠四行左对齐描述 */}
          {project.introImage3 && (
            <figure className={`lightbox__intro-figure${project.introImage3Desc ? ' lightbox__intro-figure--desc' : ''}${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage3}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage3), aspectRatio: getAspect(project.introImage3) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage3)}
                sizes={SIZES.full}
              />
              {project.introImage3Desc && (
                <figcaption className="lightbox__intro-desc-right">
                  {project.introImage3Title && (
                    <span className="lightbox__intro-desc-title">{project.introImage3Title}</span>
                  )}
                  {project.introImage3Desc}
                </figcaption>
              )}
            </figure>
          )}
          {/* 视频1(2026-11-18 用户要求):图3 下,版心宽度(min(1400,vw−48)
             居中+圆角,非页面宽度);静音循环,进视口自动播/离视口暂停
             (IO 0.5),reduced-motion 不自动播 */}
          {project.introVideo && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--core">
              <video
                className="lightbox__intro-video"
                src={project.introVideo}
                muted
                loop
                playsInline
                preload="metadata"
              />
            </figure>
          )}
          {/* 第二标题(2026-11-18 用户要求):视频下空一点距离,居中;
             2026-11-22 影刃:四分之一页 + 紧贴英文大标题;深色内页变体 */}
          {project.sectionTitle2 && (
            <section className={`lightbox__intro-subheading${project.interiorDark ? ' lightbox__intro-heading--dark' : ''}`}>
              <h2 className="lightbox__intro-title">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.sectionTitle2}</span>
              </h2>
              {project.sectionTitle2En && (
                <p className="lightbox__intro-en">{project.sectionTitle2En}</p>
              )}
            </section>
          )}
          {/* 图4/图5(2026-11-18 用户要求):页面宽度全档贴边;图5 与图4 间
             距"空一点点"(tight,比常规 24-48px 小);2026-11-22 影刃:图4
             右二分之一居中放大标题+两行居中描述(与图3 同款) */}
          {project.introImage4 && (
            <figure className={`lightbox__intro-figure${project.introImage4Desc ? ' lightbox__intro-figure--desc' : ''}${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage4}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage4), aspectRatio: getAspect(project.introImage4) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage4)}
                sizes={SIZES.full}
              />
              {project.introImage4Desc && (
                <figcaption className="lightbox__intro-desc-right">
                  {project.introImage4Title && (
                    <span className="lightbox__intro-desc-title">{project.introImage4Title}</span>
                  )}
                  {project.introImage4Desc}
                </figcaption>
              )}
            </figure>
          )}
          {/* 图5(2026-11-22 影刃用户要求):图4 下方,版心宽度左右分栏——
             左半图(5.jpg 竖图)+右半与上面同款的大标题+居中描述;
             手机堆叠(图全宽、文字下图居中) */}
          {project.splitImage && (
            <div className="lightbox__intro-split">
              <figure className="lightbox__intro-split-fig">
                <img
                  src={project.splitImage}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.splitImage), aspectRatio: getAspect(project.splitImage) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.splitImage)}
                  sizes={SIZES.half}
                />
              </figure>
              {project.splitImageDesc && (
                <figcaption className="lightbox__intro-split-desc">
                  {project.splitImageTitle && (
                    <span className="lightbox__intro-desc-title">{project.splitImageTitle}</span>
                  )}
                  {project.splitImageDesc}
                </figcaption>
              )}
            </div>
          )}
          {project.introImage5 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--tight">
              <img
                src={project.introImage5}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage5), aspectRatio: getAspect(project.introImage5) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage5)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {/* 视频2/视频3(2026-11-18 用户要求):图5 下依次排列,版心宽度;
             行为与视频1 相同(静音循环+进视口自动播/离视口暂停) */}
          {project.introVideo2 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--core">
              <video
                className="lightbox__intro-video"
                src={project.introVideo2}
                muted
                loop
                playsInline
                preload="metadata"
              />
              {project.introVideo2Caption && (
                <figcaption className="lightbox__intro-vcap">{project.introVideo2Caption}</figcaption>
              )}
            </figure>
          )}
          {project.introVideo3 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--core">
              <video
                className="lightbox__intro-video"
                src={project.introVideo3}
                muted
                loop
                playsInline
                preload="metadata"
              />
              {project.introVideo3Caption && (
                <figcaption className="lightbox__intro-vcap">{project.introVideo3Caption}</figcaption>
              )}
            </figure>
          )}
          {/* 图6/图7(2026-11-18 用户要求):视频3 下方,页面宽度全档贴边;
             图7 与图6 上下黏在一起零间隙(--flush);2026-11-22 影刃:图6
             下方接居中大标题+三行小字(居中页面对齐) */}
          {project.introImage6 && (
            <figure className={`lightbox__intro-figure${project.introImage6Core ? ' lightbox__intro-figure--core' : ''}${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage6}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage6), aspectRatio: getAspect(project.introImage6) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage6)}
                sizes={project.introImage6Core ? SIZES.board : SIZES.full}
              />
            </figure>
          )}
          {(project.introImage6Title || project.introImage6Note) && (
            <div className="lightbox__intro-below">
              {project.introImage6Title && (
                <h2 className="lightbox__intro-desc-title">{project.introImage6Title}</h2>
              )}
              {project.introImage6Note && (
                <p className="lightbox__intro-below-note">{project.introImage6Note}</p>
              )}
            </div>
          )}
          {/* 图6 下方四分之一页居中大标题+紧贴英文大标题(2026-11-22 影刃
             用户要求):secondHeading 渲染位在图6 文字块之后(区别于流刃
             视频后的 sectionTitle2 位) */}
          {project.secondHeading && (
            <section className={`lightbox__intro-subheading${project.interiorDark ? ' lightbox__intro-heading--dark' : ''}`}>
              <h2 className="lightbox__intro-title">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.secondHeading}</span>
              </h2>
              {project.secondHeadingEn && (
                <p className="lightbox__intro-en">{project.secondHeadingEn}</p>
              )}
            </section>
          )}
          {/* 步骤1(2026-11-22 影刃用户要求):居中标题+视频1(原生分辨率
             居中,进视口自动播/离视口暂停,与引言视频同机制) */}
          {project.stepTitle1 && (
            <h2 className={`lightbox__intro-step${project.interiorDark ? ' lightbox__intro-step--dark' : ''}`}>{project.stepTitle1}</h2>
          )}
          {project.stepVideo1 && (
            <figure className={`lightbox__intro-figure lightbox__intro-figure--core${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <video
                style={{ borderRadius: 24 }}
                className="lightbox__intro-video lightbox__intro-video--round"
                src={project.stepVideo1}
                muted
                loop
                playsInline
                preload="metadata"
              />
            </figure>
          )}
          {/* 步骤2(2026-11-22 影刃用户要求):居中标题+视频2(版心宽度) */}
          {project.stepTitle2 && (
            <h2 className={`lightbox__intro-step${project.interiorDark ? ' lightbox__intro-step--dark' : ''}`}>{project.stepTitle2}</h2>
          )}
          {project.stepVideo2 && (
            <figure className={`lightbox__intro-figure lightbox__intro-figure--core${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <video
                style={{ borderRadius: 24 }}
                className="lightbox__intro-video lightbox__intro-video--round"
                src={project.stepVideo2}
                muted
                loop
                playsInline
                preload="metadata"
              />
            </figure>
          )}
          {/* 步骤3(2026-11-22 影刃用户要求):居中标题+视频3(版心宽度) */}
          {project.stepTitle3 && (
            <h2 className={`lightbox__intro-step${project.interiorDark ? ' lightbox__intro-step--dark' : ''}`}>{project.stepTitle3}</h2>
          )}
          {project.stepVideo3 && (
            <figure className={`lightbox__intro-figure lightbox__intro-figure--core${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <video
                style={{ borderRadius: 24 }}
                className="lightbox__intro-video lightbox__intro-video--round"
                src={project.stepVideo3}
                muted
                loop
                playsInline
                preload="metadata"
              />
            </figure>
          )}
          {/* 步骤4(2026-11-22 影刃用户要求):居中标题+视频4(版心宽度) */}
          {project.stepTitle4 && (
            <h2 className={`lightbox__intro-step${project.interiorDark ? ' lightbox__intro-step--dark' : ''}`}>{project.stepTitle4}</h2>
          )}
          {project.stepVideo4 && (
            <figure className={`lightbox__intro-figure lightbox__intro-figure--core${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <video
                style={{ borderRadius: 24 }}
                className="lightbox__intro-video lightbox__intro-video--round"
                src={project.stepVideo4}
                muted
                loop
                playsInline
                preload="metadata"
              />
            </figure>
          )}
          {project.stepVideo4Note && (
            <p className="lightbox__intro-step-note">{project.stepVideo4Note}</p>
          )}
          {project.introImage7 && (
            <figure className={`lightbox__intro-figure lightbox__intro-figure--flush${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage7}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage7), aspectRatio: getAspect(project.introImage7) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage7)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {/* 视频5(2026-11-22 影刃用户要求):图7 下,版心宽度、圆角 24px
             (与上面步骤视频同)、下接描述 */}
          {project.stepVideo5 && (
            <figure className={`lightbox__intro-figure lightbox__intro-figure--core${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <video
                style={{ borderRadius: 24 }}
                className="lightbox__intro-video lightbox__intro-video--round"
                src={project.stepVideo5}
                muted
                loop
                playsInline
                preload="metadata"
              />
            </figure>
          )}
          {project.stepVideo5Note && (
            <p className="lightbox__intro-step-note">{project.stepVideo5Note}</p>
          )}
          {/* 第三标题(2026-11-18 用户要求):四分之一页居中(复用 heading
             样式,桌面 25vh/手机按常设规则缩为小间隙) */}
          {project.sectionTitle3 && (
            <section className="lightbox__intro-heading">
              <h2 className="lightbox__intro-title">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.sectionTitle3}</span>
              </h2>
            </section>
          )}
          {/* 图8(2026-11-18 用户要求):页面宽度全档贴边;
             2026-11-22 影刃:introImage8Core=版心宽度变体 */}
          {project.introImage8 && (
            <figure className={`lightbox__intro-figure${project.introImage8Core ? ' lightbox__intro-figure--core' : ''}${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage8}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage8), aspectRatio: getAspect(project.introImage8) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage8)}
                sizes={project.introImage8Core ? SIZES.board : SIZES.full}
              />
            </figure>
          )}
          {/* 视频4(2026-11-18 用户要求):图8 下,版心宽度;下方三行小字描述 */}
          {project.introVideo4 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--core">
              <video
                className="lightbox__intro-video"
                src={project.introVideo4}
                muted
                loop
                playsInline
                preload="metadata"
              />
              {project.introVideo4Caption && (
                <figcaption className="lightbox__intro-vcap">
                  {project.introVideo4Caption.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </figcaption>
              )}
            </figure>
          )}
          {/* 第四标题(2026-11-18 用户要求):四分之一页居中(桌面 25vh/
             手机按常设规则缩为小间隙) */}
          {project.sectionTitle4 && (
            <section className="lightbox__intro-heading">
              <h2 className="lightbox__intro-title">
                {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.sectionTitle4}</span>
              </h2>
            </section>
          )}
          {/* 图9(2026-11-18 用户要求):版心宽度(min(1400,vw−48)居中+
             圆角 8px);introImage9Tight=与上图小间隙,2026-11-22 影刃
             用户改 introImage9Flush=与图8 零间隙紧贴 */}
          {project.introImage9 && (
            <figure className={`lightbox__intro-figure lightbox__intro-figure--core${project.introImage9Tight ? ' lightbox__intro-figure--tight' : ''}${project.introImage9Flush ? ' lightbox__intro-figure--flush' : ''}${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage9}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage9), aspectRatio: getAspect(project.introImage9) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage9)}
                sizes={SIZES.board}
              />
            </figure>
          )}
          {/* 视频6(2026-11-22 影刃用户要求):图9 下,版心宽度、圆角 24px
             +下接两行居中描述 */}
          {project.stepVideo6 && (
            <figure className={`lightbox__intro-figure lightbox__intro-figure--core${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <video
                style={{ borderRadius: 24 }}
                className="lightbox__intro-video lightbox__intro-video--round"
                src={project.stepVideo6}
                muted
                loop
                playsInline
                preload="metadata"
              />
            </figure>
          )}
          {project.stepVideo6Note && (
            <p className="lightbox__intro-step-note">{project.stepVideo6Note}</p>
          )}
          {/* 2026-11-29 用户要求:图12 上方大标题「最终众筹价格」+
             橙色短横线(黑底白字,影刃内页黑色),与视频6 留有一定间隙 */}
          {project.image12Title && (
            <section className="lightbox__intro-heading lightbox__intro-heading--dark lightbox__intro-heading--price">
              <h2 className="lightbox__intro-title">
                <span className="lightbox__intro-title-accent">{project.image12Title}</span>
              </h2>
            </section>
          )}
          {/* 图12(2026-11-29 用户要求):影刃视频6 下方,版心宽度;
             仅影刃(带 image12Title 的卡片),流刃的图12 走下方
             图11 后的原有渲染块,避免重复渲染 */}
          {project.introImage12 && project.image12Title && (
            <figure className={`lightbox__intro-figure lightbox__intro-figure--core${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage12}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage12), aspectRatio: getAspect(project.introImage12) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage12)}
                sizes={SIZES.board}
              />
            </figure>
          )}
          {/* 图10(2026-11-18 用户要求):流刃=版心宽度+tight 间隙;2026-11-22
             影刃=页面宽度全档贴边(无修饰类) */}
          {project.introImage10 && (
            <figure className={`lightbox__intro-figure${project.introImage10Core ? ' lightbox__intro-figure--core' : ''}${project.introImage10Tight ? ' lightbox__intro-figure--tight' : ''}${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage10}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage10), aspectRatio: getAspect(project.introImage10) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage10)}
                sizes={project.introImage10Core ? SIZES.board : SIZES.full}
              />
              {project.introImage10Caption && (
                <figcaption className="lightbox__intro-vcap">
                  {project.introImage10Caption.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </figcaption>
              )}
            </figure>
          )}
          {/* 图11(2026-11-18 用户要求):流刃=版心宽度;2026-11-22 影刃=
             页面宽度全档贴边+与图10 零间隙(--flush) */}
          {project.introImage11 && (
            <figure className={`lightbox__intro-figure${project.introImage11Core ? ' lightbox__intro-figure--core' : ''}${project.introImage11Flush ? ' lightbox__intro-figure--flush' : ''}${project.interiorDark ? ' lightbox__intro-figure--dark' : ''}`}>
              <img
                src={project.introImage11}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage11), aspectRatio: getAspect(project.introImage11) }}
                loading="lazy"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage11)}
                sizes={project.introImage11Core ? SIZES.board : SIZES.full}
              />
              {project.introImage11Caption && (
                <figcaption className="lightbox__intro-vcap">
                  {project.introImage11Caption.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </figcaption>
              )}
            </figure>
          )}
          {/* 图12(2026-11-18 用户要求):图11 下方,版心宽度;图下小字居中。
             2026-11-29:影刃的图12 改在视频6 下方(image12Title 卡片),
             此处跳过避免重复;流刃保持原样 */}
          {project.introImage12 && !project.image12Title && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--core">
              <img
                src={project.introImage12}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage12), aspectRatio: getAspect(project.introImage12) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage12)}
                sizes={SIZES.board}
              />
              {project.introImage12Caption && (
                <figcaption className="lightbox__intro-vcap">
                  {project.introImage12Caption.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </figcaption>
              )}
            </figure>
          )}
          {/* 图12 小字下:居中大标题「最终众筹价格」+橙色短横线+图15
             (版心宽度,与下方图13 留间隙;2026-12-10 用户要求) */}
          {project.introImage15Title && (
            <section className="lightbox__intro-heading lightbox__intro-heading--price">
              <h2 className="lightbox__intro-title">
                <span className="lightbox__intro-title-accent">{project.introImage15Title}</span>
              </h2>
            </section>
          )}
          {project.introImage15 && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.introImage15}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.introImage15), aspectRatio: getAspect(project.introImage15) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.introImage15)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}
          {/* 图13/图14(2026-11-18 用户要求):图12 下方,均页面宽度全档
             贴边;2026-12-06 用户要求:图14 与图13 上下紧贴零间隙
             (--tight → --flush) */}
          {project.introImage13 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.introImage13}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage13), aspectRatio: getAspect(project.introImage13) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage13)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {project.introImage14 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--flush">
              <img
                src={project.introImage14}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.introImage14), aspectRatio: getAspect(project.introImage14) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.introImage14)}
                sizes={SIZES.full}
              />
            </figure>
          )}

          {/* ── Hero + Meta (shared background) ── */}
          <section ref={heroRef} className={`lightbox__hero${isLight ? ' lightbox__hero--light' : ''}${project.heroClass ? ` lightbox__hero--${project.heroClass}` : ''}${project.heroFade ? ' lightbox__hero--fade' : ''}`} style={{ background: heroBg }}>
            {/* 无英雄媒体(heroVideo/heroImage)的卡片不再渲染占位灰盒——
                2026-10-22 用户要求删除所有卡片内的空白内容,后续逐个补上 */}
            {(project.heroVideo || project.heroImage || project.metaInHero) && (
              <div className={`lightbox__hero-img${project.metaInHero ? ' lightbox__hero-img--overlay' : ''}${project.heroNoPadding ? ' lightbox__hero-img--no-pad' : ''}`}>
              {project.heroVideo ? (
                <>
                  <div className={`lightbox__hero-video-wrap${Array.isArray(project.tagline) ? ' lightbox__hero-video-wrap--side' : ''}`}>
                    <video
                      ref={videoRef}
                      className="lightbox__hero-video"
                      src={project.heroVideo}
                      poster={posterFor(project.heroVideo) || (isMobile ? project.image : undefined)}
                      autoPlay
                      preload="metadata"
                      muted
                      playsInline
                      key={project.id}
                      style={{ background: heroBg }}
                      onEnded={() => { heroTextLocked.current = true; setVideoEnded(true) }}
                      onPlay={() => { if (!heroTextLocked.current) setVideoEnded(false) }}
                    />
                    {project.tagline && Array.isArray(project.tagline) && project.heroClass !== 'ring' && (
                      <div className={`lightbox__hero-tagline lightbox__hero-tagline--right${videoEnded ? ' lightbox__hero-tagline--visible' : ''}`}>
                        {project.tagline.map((line, i) => (
                          <span key={i} className="lightbox__hero-tagline-line" style={{ transitionDelay: `${i * 0.4}s` }}>
                            {line}
                          </span>
                        ))}
                      </div>
                    )}
                    {/* 字符串 tagline(pendant-1):位于视频正下方、随 wrap 居中;
                        视频完整播完后淡入(opacity 0→1,800ms),故障 3s 兜底 */}
                    {project.tagline && !Array.isArray(project.tagline) && (
                      <p className={`lightbox__hero-tagline lightbox__hero-tagline--below${videoEnded ? ' lightbox__hero-tagline--visible' : ''}`}>
                        {project.tagline}
                      </p>
                    )}
                  </div>
                  {project.heroClass === 'ring' && project.tagline && Array.isArray(project.tagline) && (
                    <div className={`lightbox__hero-tagline lightbox__hero-tagline--right${videoEnded ? ' lightbox__hero-tagline--visible' : ''}`}>
                      {project.tagline.map((line, i) => (
                        <span key={i} className="lightbox__hero-tagline-line" style={{ transitionDelay: `${i * 0.4}s` }}>
                          {line}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              ) : project.heroImage ? (
                <>
                <div className="lightbox__hero-image-wrap">
                  <div className="lightbox__hero-image-box">
                    <img src={project.heroImage} alt={project.title} className="lightbox__hero-image" decoding="async" srcSet={getSrcSet(project.heroImage)} sizes={SIZES.full} />
                  </div>
                  {project.tagline && (
                    <div className={`lightbox__hero-tagline ${project.taglineRight ? 'lightbox__hero-tagline--right' : 'lightbox__hero-tagline--left'}${!project.heroVideo || videoEnded ? ' lightbox__hero-tagline--visible' : ''}`}>
                      {project.tagline.split('，').map((line, i) => (
                        <span key={i} className="lightbox__hero-tagline-line">{line}</span>
                      ))}
                    </div>
                  )}
                  {project.metaInHero && project.metaInHeroInline && (
                    <div className="lightbox__meta lightbox__meta--overlay lightbox__meta--overlay-inline">
                      <MetaRows project={project} />
                      <div className="lightbox__meta-line">
                        <span>{project.year}</span>
                        <span>{project.duration}</span>
                        <span>{project.type}</span>
                        <span>{project.skills}</span>
                      </div>
                    </div>
                  )}
                </div>
                {/* 首图大标题(2026-12-03 岩伐):直接叠在首页(hero-img,
                   position:relative)之上——2026-12-03 三改:两词在首页
                   上下居中,利刃在左边三分之一居中位置的中间先出、出鞘
                   在右边三分之一居中位置的中间后出,依次=图片→利刃→出鞘 */}
                {project.heroBigTitle && (
                  <div className="lightbox__hero-big-title">
                    {Array.isArray(project.heroBigTitle) ? (
                      project.heroBigTitle.map((part, i) => (
                        <span key={i} className="lightbox__hero-big-title-part">
                          {part}
                        </span>
                      ))
                    ) : (
                      /* 字符串形态(2026-12-11 空气炸锅):页面左边二分之一
                         居中、垂直居中,图片渐现完成后延迟淡入 */
                      <span className="lightbox__hero-big-title-part lightbox__hero-big-title-part--half">
                        {project.heroBigTitle}
                      </span>
                    )}
                  </div>
                )}
                </>
              ) : null}
              {project.metaInHero && !project.metaInHeroInline && (
                <div className="lightbox__meta lightbox__meta--overlay">
                  <MetaRows project={project} />
                  <div className="lightbox__meta-line">
                    <span>{project.year}</span>
                    <span>{project.duration}</span>
                    <span>{project.type}</span>
                    <span>{project.skills}</span>
                  </div>
                </div>
              )}
              </div>
            )}
            {/* Meta block — standalone (below hero);firstMeta(擦窗机)的
                四行字已移上首图,这里不再渲染 */}
            {/* 2026-11-29 用户规则:右侧没有 Kickstarter 图片时四行字
               页面居中(与氚管吊坠同款);有图则保持左字右图 */}
            {!project.metaInHero && !project.firstMeta && (
              <div className={`lightbox__meta${project.metaInline ? ' lightbox__meta--inline' : ''}${project.metaImage ? ' lightbox__meta--with-image' : ''}${(project.metaCenter || !project.metaImage) ? ' lightbox__meta--center' : ''}${project.metaWhite ? ' lightbox__meta--white' : ''}${project.metaAiry ? ' lightbox__meta--airy' : ''}`} data-reveal>
                {project.metaInline ? (
                  <p className="lightbox__meta-line">{project.year} · {project.duration} · {project.type} · {project.skills}</p>
                ) : (
                  <div className="lightbox__meta-content">
                    <MetaRows project={project} />
                    {project.metaImage && (
                      <div className="lightbox__meta-image">
                        {project.metaLink ? (
                          <a href={project.metaLink} target="_blank" rel="noopener noreferrer" className="lightbox__meta-image-link">
                            {/* 2026-11-15:meta 缩略图仅 max-width/max-height,加载前固有
                                尺寸 0×0,若开灯箱时在折叠线下 lazy 永不触发→永久不可见;
                                改 eager(灯箱首屏元素,480w webp 仅 ~11KB)。 */}
                            <img src={project.metaImage} alt="" decoding="async" srcSet={getSrcSet(project.metaImage)} sizes={SIZES.meta} />
                            <svg className="lightbox__meta-image-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="9 6 15 12 9 18" />
                            </svg>
                          </a>
                        ) : (
                          <>
                            <img src={project.metaImage} alt="" decoding="async" srcSet={getSrcSet(project.metaImage)} sizes={SIZES.meta} />
                            <svg className="lightbox__meta-image-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="9 6 15 12 9 18" />
                            </svg>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 四行字下居中小标题 soon(2026-12-11 戒指):黑色背景白字 */}
          {project.soonTitle && (
            <section className="lightbox__soon">
              <p className="lightbox__soon-text">{project.soonTitle}</p>
            </section>
          )}

          {/* 四行字下居中大标题(2026-12-11 空气炸锅);
             橙色短横线按卡片开关(2026-12-11 挂烫机无横线) */}
          {project.belowMetaTitle && (
            <section className="lightbox__intro-heading">
              <h2 className="lightbox__intro-title">{project.belowMetaTitleLine ? <span className="lightbox__intro-title-accent">{project.belowMetaTitle}</span> : project.belowMetaTitle}</h2>
            </section>
          )}

          {/* 四行字下居中大标题+图(页面宽度全档贴边;2026-12-11 挂烫机);
             小字描述叠在图1 内部左侧二分之一、垂直居中(同日用户改:
             在图内而不是图下,与擦窗机器人图10 同款) */}
          {project.app2Title && (
            <section className="lightbox__intro-heading">
              {/* 2026-12-11 用户要求:标题下橙色短横线 */}
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app2Title}</span></h2>
            </section>
          )}
          {project.app2Image && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--note">
              <img
                src={project.app2Image}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app2Image), aspectRatio: getAspect(project.app2Image) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app2Image)}
                sizes={SIZES.full}
              />
              {project.app2Note && (
                <div className="lightbox__note-half-left">{project.app2Note}</div>
              )}
            </figure>
          )}

          {/* 图1 下紧贴着图2(页面宽度全档贴边零间隙;2026-12-11 挂烫机);
             图2 内右侧二分之一垂直居中叠小字描述(与擦窗机器人图内
             小字同款,黑字无阴影) */}
          {project.app2Image2 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--note lightbox__intro-figure--flush">
              <img
                src={project.app2Image2}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app2Image2), aspectRatio: getAspect(project.app2Image2) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app2Image2)}
                sizes={SIZES.full}
              />
              {project.app2Note2 && (
                <div className="lightbox__note-half-right">{project.app2Note2}</div>
              )}
            </figure>
          )}

          {/* 图2 下:居中标题+图3(版心宽度)+图3 下居中小字描述
             (2026-12-11 挂烫机) */}
          {project.app2Title2 && (
            /* 2026-12-11 用户要求:标题与图3 间隙小一点(furn-oak 档);
               同日:标题下橙色短横线 */
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app2Title2}</span></h2>
            </section>
          )}
          {project.app2Image3 && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.app2Image3}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.app2Image3), aspectRatio: getAspect(project.app2Image3) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.app2Image3)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}
          {project.app2Note3 && (
            <section className="lightbox__product">
              <p className="lightbox__product-note-center">{project.app2Note3}</p>
            </section>
          )}

          {/* 图3 小字下:居中大标题+图4(页面宽度全档贴边;
             2026-12-11 挂烫机) */}
          {project.app2Title3 && (
            /* 2026-12-11 用户要求:标题与图4 间隙小一点(furn-oak 档);
               同日:标题下橙色短横线 */
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app2Title3}</span></h2>
            </section>
          )}
          {project.app2Image4 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.app2Image4}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app2Image4), aspectRatio: getAspect(project.app2Image4) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app2Image4)}
                sizes={SIZES.full}
              />
            </figure>
          )}

          {/* 图4 下:最后放图5(页面宽度全档贴边;2026-12-11 挂烫机) */}
          {project.app2Image5 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.app2Image5}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app2Image5), aspectRatio: getAspect(project.app2Image5) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app2Image5)}
                sizes={SIZES.full}
              />
            </figure>
          )}

          {/* 四行字下居中大标题+图1(页面宽度全档贴边;2026-12-11 萃茶机);
             图1 内右侧二分之一垂直居中叠小字描述(与挂烫机图2 同款) */}
          {project.app3Title && (
            <section className="lightbox__intro-heading">
              {/* 2026-12-11 用户要求:标题下橙色短横线 */}
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app3Title}</span></h2>
            </section>
          )}
          {project.app3Image && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--note">
              <img
                src={project.app3Image}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app3Image), aspectRatio: getAspect(project.app3Image) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app3Image)}
                sizes={SIZES.full}
              />
              {project.app3Note && (
                <div className="lightbox__note-half-right">{project.app3Note}</div>
              )}
            </figure>
          )}

          {/* 图1 下紧贴着图2(页面宽度全档贴边零间隙;2026-12-11 萃茶机);
             图2 内左侧二分之一垂直居中叠标题+标题下居中小字 */}
          {project.app3Image2 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--note lightbox__intro-figure--flush">
              <img
                src={project.app3Image2}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app3Image2), aspectRatio: getAspect(project.app3Image2) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app3Image2)}
                sizes={SIZES.full}
              />
              {(project.app3Title2 || project.app3Note2) && (
                <div className="lightbox__note-stack-left">
                  {project.app3Title2 && <h3 className="lightbox__note-stack-title">{project.app3Title2}</h3>}
                  {project.app3Note2 && <p className="lightbox__note-stack-text">{project.app3Note2}</p>}
                </div>
              )}
            </figure>
          )}

          {/* 图2 下:图3(页面宽度全档贴边)+图3 下居中小字描述
             (2026-12-11 萃茶机) */}
          {project.app3Image3 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.app3Image3}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app3Image3), aspectRatio: getAspect(project.app3Image3) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app3Image3)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {project.app3Note3 && (
            <section className="lightbox__product">
              <p className="lightbox__product-note-center">{project.app3Note3}</p>
            </section>
          )}

          {/* 四行字下居中大标题+图1(页面宽度全档贴边;2026-12-12 电煮锅);
             图1 内右侧二分之一垂直居中叠标题+标题下小字 */}
          {project.app4Title && (
            <section className="lightbox__intro-heading">
              {/* 2026-12-12 用户要求:标题下橙色短横线 */}
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app4Title}</span></h2>
            </section>
          )}
          {project.app4Image && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--note">
              <img
                src={project.app4Image}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app4Image), aspectRatio: getAspect(project.app4Image) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app4Image)}
                sizes={SIZES.full}
              />
              {(project.app4TitleIn || project.app4Note) && (
                /* 2026-12-12 用户改:图1 的字改放左边二分之一 */
                <div className="lightbox__note-stack-left">
                  {project.app4TitleIn && <h3 className="lightbox__note-stack-title">{project.app4TitleIn}</h3>}
                  {project.app4Note && <p className="lightbox__note-stack-text">{project.app4Note}</p>}
                </div>
              )}
            </figure>
          )}

          {/* 图1 下紧贴着图2(页面宽度全档贴边零间隙;2026-12-12 电煮锅);
             图2 内左侧二分之一垂直居中叠标题+标题下小字 */}
          {project.app4Image2 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--note lightbox__intro-figure--flush">
              <img
                src={project.app4Image2}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app4Image2), aspectRatio: getAspect(project.app4Image2) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app4Image2)}
                sizes={SIZES.full}
              />
              {(project.app4TitleIn2 || project.app4Note2) && (
                /* 2026-12-12 用户改:图2 的字改放右边二分之一 */
                <div className="lightbox__note-stack-right">
                  {project.app4TitleIn2 && <h3 className="lightbox__note-stack-title">{project.app4TitleIn2}</h3>}
                  {project.app4Note2 && <p className="lightbox__note-stack-text">{project.app4Note2}</p>}
                </div>
              )}
            </figure>
          )}

          {/* 图2 下:图3(页面宽度全档贴边)+图3 下居中小字描述
             (2026-12-12 电煮锅) */}
          {project.app4Image3 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.app4Image3}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app4Image3), aspectRatio: getAspect(project.app4Image3) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app4Image3)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {project.app4Note3 && (
            /* 2026-12-12 用户要求:与图3 间隙大一点(--spaced-top 档) */
            <section className="lightbox__product lightbox__product--spaced-top">
              <p className="lightbox__product-note-center">{project.app4Note3}</p>
            </section>
          )}

          {/* 图3 小字下:居中大标题+图4(版心宽度;2026-12-12 电煮锅);
             大标题与图4 间隙小一点(furn-oak 档) */}
          {project.app4Title4 && (
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              {/* 2026-12-12 用户要求:标题下橙色短横线 */}
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app4Title4}</span></h2>
            </section>
          )}
          {project.app4Image4 && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.app4Image4}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.app4Image4), aspectRatio: getAspect(project.app4Image4) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.app4Image4)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}

          {/* 图4 下:最后放图5(页面宽度全档贴边;2026-12-12 电煮锅) */}
          {project.app4Image5 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.app4Image5}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app4Image5), aspectRatio: getAspect(project.app4Image5) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app4Image5)}
                sizes={SIZES.full}
              />
            </figure>
          )}

          {/* 图3 小字下:居中大标题+图4(版心宽度)+图4 下小字描述
             (2026-12-11 萃茶机) */}
          {project.app3Title4 && (
            /* 2026-12-11 用户要求:标题与图4 间隙小一点(furn-oak 档);
               同日:标题下橙色短横线 */
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app3Title4}</span></h2>
            </section>
          )}
          {project.app3Image4 && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.app3Image4}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.app3Image4), aspectRatio: getAspect(project.app3Image4) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.app3Image4)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}
          {project.app3Note4 && (
            <section className="lightbox__product">
              <p className="lightbox__product-note-center">{project.app3Note4}</p>
            </section>
          )}

          {/* 图3 小字下:居中大标题+大标题下小标题+图5(版心宽度;
             2026-12-11 萃茶机) */}
          {project.app3Title3 && (
            /* 2026-12-11 用户要求:大标题与下图间隙小一点(furn-oak 档);
               同日再改:与小标题间隙再小一点(--tightsub);
               同日:标题下橙色短横线 */
            <section className="lightbox__intro-heading lightbox__furn-oak-heading lightbox__intro-heading--tightsub">
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app3Title3}</span></h2>
            </section>
          )}
          {project.app3Sub3 && (
            /* 2026-12-11 用户要求:小标题紧贴大标题下方(--tight) */
            <section className="lightbox__small-heading lightbox__small-heading--tight">
              <h3 className="lightbox__small-heading-text">{project.app3Sub3}</h3>
            </section>
          )}
          {project.app3Image5 && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.app3Image5}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.app3Image5), aspectRatio: getAspect(project.app3Image5) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.app3Image5)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}

          {/* 四行字下放图(2026-12-06 羽毛钢笔):版心宽度,白底圆角;
             2026-12-11 空气炸锅:图2 同板块内空一两行间隙(fig+fig 默认
             clamp(24,4vh,48) 间距) */}
          {project.belowMetaImage && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.belowMetaImage}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.belowMetaImage), aspectRatio: getAspect(project.belowMetaImage) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.belowMetaImage)}
                  sizes={SIZES.board}
                />
              </figure>
              {project.belowMetaImage2 && (
                <figure className="lightbox__product-fig">
                  <img
                    src={project.belowMetaImage2}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.belowMetaImage2), aspectRatio: getAspect(project.belowMetaImage2) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.belowMetaImage2)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
            </section>
          )}
          {/* 设计过程大标题+图3(页面宽度全档贴边)+CMF 小标题+图4
             (页面宽度全档贴边;2026-12-11 空气炸锅) */}
          {project.designProcessTitle && (
            <section className="lightbox__intro-heading">
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.designProcessTitle}</span></h2>
            </section>
          )}
          {project.designProcessImage && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.designProcessImage}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.designProcessImage), aspectRatio: getAspect(project.designProcessImage) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.designProcessImage)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {project.designCmfTitle && (
            <section className="lightbox__small-heading">
              <h3 className="lightbox__small-heading-text">{project.designCmfTitle}</h3>
            </section>
          )}
          {project.designCmfImage && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.designCmfImage}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.designCmfImage), aspectRatio: getAspect(project.designCmfImage) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.designCmfImage)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {/* 图4 下小字描述(2026-12-11 空气炸锅):视觉居中对齐 */}
          {project.designCmfNote && (
            <section className="lightbox__product">
              <p className="lightbox__product-note-center">{project.designCmfNote}</p>
            </section>
          )}
          {/* 图5 上方大标题(2026-12-11 空气炸锅):「一碗两用」 */}
          {project.app5Title && (
            <section className="lightbox__intro-heading">
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app5Title}</span></h2>
            </section>
          )}
          {/* 图5(2026-12-11 空气炸锅):大标题下方;同日用户改:页面宽度
             全档贴边、响应式缩放(无圆角);图5 下居中小字描述 */}
          {project.app5Image && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.app5Image}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app5Image), aspectRatio: getAspect(project.app5Image) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app5Image)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {project.app5Note && (
            /* 2026-12-11 用户要求:这段描述与图5 的距离大一点 */
            <section className="lightbox__product lightbox__product--spaced-top">
              <p className="lightbox__product-note-center">{project.app5Note}</p>
            </section>
          )}
          {/* 图5 下两张图左右排布(2026-12-11 空气炸锅):左图9 贴版心左、
             右图8 贴版心右,顶部对齐,两图间小间隙 */}
          {(project.appPairLeft || project.appPairRight) && (
            <section className="lightbox__product">
              <div className={`lightbox__product-pair${project.appPairEqualHeight ? ' lightbox__product-pair--eqh' : ''}`}>
                {project.appPairLeft && (
                  <figure className="lightbox__product-pair-fig">
                    <img
                      src={project.appPairLeft}
                      alt=""
                      className="lqip-img"
                      style={{ ...lqStyle(project.appPairLeft), aspectRatio: getAspect(project.appPairLeft) }}
                      loading="lazy"
                      decoding="async"
                      onLoad={markLoaded}
                      onError={markLoaded}
                      ref={loadedRef}
                      srcSet={getSrcSet(project.appPairLeft)}
                      sizes={SIZES.half}
                    />
                  </figure>
                )}
                {project.appPairRight && (
                  <figure className="lightbox__product-pair-fig">
                    <img
                      src={project.appPairRight}
                      alt=""
                      className="lqip-img"
                      style={{ ...lqStyle(project.appPairRight), aspectRatio: getAspect(project.appPairRight) }}
                      loading="lazy"
                      decoding="async"
                      onLoad={markLoaded}
                      onError={markLoaded}
                      ref={loadedRef}
                      srcSet={getSrcSet(project.appPairRight)}
                      sizes={SIZES.half}
                    />
                  </figure>
                )}
              </div>
            </section>
          )}
          {/* 图8/图9 下居中大标题+图6(版心宽度,底部略微阴影浮起;
             2026-12-11 空气炸锅);同日:标题与图6 同属一个板块,
             下间隙缩小(furn-oak 档) */}
          {project.app6Title && (
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app6Title}</span></h2>
            </section>
          )}
          {project.app6Image && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig lightbox__product-fig--shadow">
                <img
                  src={project.app6Image}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.app6Image), aspectRatio: getAspect(project.app6Image) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.app6Image)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}
          {/* 图6 下居中大标题+图7(版心宽度;2026-12-11 空气炸锅);
             同日:标题与图7 同属一个板块,下间隙缩小(furn-oak 档) */}
          {project.app7Title && (
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.app7Title}</span></h2>
            </section>
          )}
          {project.app7Image && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.app7Image}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.app7Image), aspectRatio: getAspect(project.app7Image) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.app7Image)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}
          {/* 图10(2026-12-11 空气炸锅):最后,页面宽度全档贴边、响应式
             缩放(无圆角) */}
          {project.app10Image && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.app10Image}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.app10Image), aspectRatio: getAspect(project.app10Image) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.app10Image)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {/* 图2/图3 左右并排(2026-12-06 羽毛钢笔):版心宽度,左图贴版心
             左、右图贴版心右,两图间小间隙;底部阴影视觉浮起 */}
          {project.belowMetaPair && (
            <section className="lightbox__product">
              <div className="lightbox__product-pair">
                {project.belowMetaPair.left && (
                  <figure className="lightbox__product-pair-fig">
                    <img
                      src={project.belowMetaPair.left}
                      alt=""
                      className="lqip-img"
                      style={{ ...lqStyle(project.belowMetaPair.left), aspectRatio: getAspect(project.belowMetaPair.left) }}
                      loading="lazy"
                      decoding="async"
                      onLoad={markLoaded}
                      onError={markLoaded}
                      ref={loadedRef}
                      srcSet={getSrcSet(project.belowMetaPair.left)}
                      sizes={SIZES.half}
                    />
                    {project.belowMetaPair.leftNote && (
                      <figcaption className="lightbox__product-pair-note">{project.belowMetaPair.leftNote}</figcaption>
                    )}
                  </figure>
                )}
                {project.belowMetaPair.right && (
                  <figure className="lightbox__product-pair-fig">
                    <img
                      src={project.belowMetaPair.right}
                      alt=""
                      className="lqip-img"
                      style={{ ...lqStyle(project.belowMetaPair.right), aspectRatio: getAspect(project.belowMetaPair.right) }}
                      loading="lazy"
                      decoding="async"
                      onLoad={markLoaded}
                      onError={markLoaded}
                      ref={loadedRef}
                      srcSet={getSrcSet(project.belowMetaPair.right)}
                      sizes={SIZES.half}
                    />
                    {project.belowMetaPair.rightNote && (
                      <figcaption className="lightbox__product-pair-note">{project.belowMetaPair.rightNote}</figcaption>
                    )}
                  </figure>
                )}
              </div>
            </section>
          )}

          {/* CMF 大标题+图4(2026-12-06 羽毛钢笔):并排图下方居中大标题;
             2026-12-06 用户要求:大标题下橙色短横线 */}
          {project.cmfSectionTitle && (
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title">
                <span className="lightbox__intro-title-accent">{project.cmfSectionTitle}</span>
              </h2>
            </section>
          )}
          {project.cmfSectionImage && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.cmfSectionImage}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.cmfSectionImage), aspectRatio: getAspect(project.cmfSectionImage) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.cmfSectionImage)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}
          {/* 图5+图内小字描述(2026-12-06 羽毛钢笔):图5 版心宽度;小字
             描述叠在图5 内部(2026-12-06 用户改:在图内而不是图下),
             位于版心宽度右边二分之一、垂直居中 */}
          {project.pen3Image5 && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig lightbox__product-fig--note-inner">
                <img
                  src={project.pen3Image5}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.pen3Image5), aspectRatio: getAspect(project.pen3Image5) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.pen3Image5)}
                  sizes={SIZES.board}
                />
                {project.pen3Image5Note && (
                  <div className="lightbox__note-half-right">{project.pen3Image5Note}</div>
                )}
              </figure>
            </section>
          )}

          {/* 故事板连续板块(2026-12-03 岩伐):四行字下方,一条曲线
             串起 图1→图2/3→视频4→图5;静态无滚动动效 */}
          {project.story && <StoryBoard story={project.story} />}

          {/* ── 大标题(2026-12-03 陀螺灯):首图下四行字下方居中大标题
             (25vh 大留白档,手机按常设规则缩为小间隙) ── */}
          {project.bigTitle && (
            <section className="lightbox__intro-heading">
              <h2 className="lightbox__intro-title">
                {/* 2026-12-03 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.bigTitle}</span>
              </h2>
            </section>
          )}

          {/* ── SKETCH(2026-12-03 陀螺灯):四行字下居中标题+图1
             (版心宽度);白底固定,标题与图各自滚入 ── */}
          {project.sketchTitle && (
            <section className="lightbox__product">
              <h2 className="lightbox__product-sub">{project.sketchTitle}</h2>
              {project.sketchImage && (
                <figure className="lightbox__product-fig">
                  <img
                    src={project.sketchImage}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.sketchImage), aspectRatio: getAspect(project.sketchImage) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.sketchImage)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
              {/* 2026-12-03 用户要求:图1 下面放图2(版心宽度) */}
              {project.sketchImage2 && (
                <figure className="lightbox__product-fig">
                  <img
                    src={project.sketchImage2}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.sketchImage2), aspectRatio: getAspect(project.sketchImage2) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.sketchImage2)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
            </section>
          )}

          {/* ── 灯光效果(2026-12-03 陀螺灯):图2 下居中大标题+视频3
             (版心宽度,进视口自动循环播放、离视口暂停);2026-12-03
             再改:标题与上图/下视频间隔小一点(furn-oak 档),视频带
             全宽白底(左右两侧不露黑底) ── */}
          {project.lightTitle && (
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title">
                {/* 2026-12-03 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.lightTitle}</span>
              </h2>
            </section>
          )}
          {project.lightVideo && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--core lightbox__intro-figure--light">
              <video
                className="lightbox__intro-video"
                src={project.lightVideo}
                muted
                loop
                playsInline
                preload="metadata"
              />
            </figure>
          )}
          {/* 图4(2026-12-03 用户要求):视频3 下方,页面宽度全档贴边、
             响应式缩放(无圆角);2026-12-03 再改:顶部紧贴视频3 底部
             (--flush) */}
          {project.lightImage && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--flush">
              <img
                src={project.lightImage}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.lightImage), aspectRatio: getAspect(project.lightImage) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.lightImage)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {/* 图4/图5 之间标题(2026-12-03 用户要求):黑底白字,与图4
             留一点间隙(上 padding)、紧挨图5(下 padding 小);图5 保持
             --flush 贴住标题带底缘 */}
          {project.glowTitle && (
            /* 2026-12-03 用户要求:黑底预加载固定、滑到此处无动画,
               背景与文字都直接完整呈现(去掉 reveal) */
            <section className="lightbox__glow-title">
              <h2 className="lightbox__glow-title-text">{project.glowTitle}</h2>
            </section>
          )}
          {/* 图5(2026-12-03 用户要求):紧接着图4(顶部零间隙 --flush),
             页面宽度全档贴边、响应式缩放(无圆角) */}
          {project.lightImage2 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--flush">
              <img
                src={project.lightImage2}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.lightImage2), aspectRatio: getAspect(project.lightImage2) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.lightImage2)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {/* ── CMF(2026-12-03 陀螺灯):图5 下居中大标题+图6
             (版心宽度);上下间隙用 furn-oak 缩小档;cmfImage 守卫=
             仅单图版(陀螺灯),夹爪笔用 cmfImages 数组走后面区块 */}
          {project.cmfTitle && project.cmfImage && (
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title">
                {/* 2026-12-03 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.cmfTitle}</span>
              </h2>
            </section>
          )}
          {project.cmfImage && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.cmfImage}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.cmfImage), aspectRatio: getAspect(project.cmfImage) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.cmfImage)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}

          {/* ── 最终呈现(2026-12-03 陀螺灯):图6 下居中大标题+
             横滚图片板块(钢笔式毛笔同款 FurnCarousel,依次
             图7-12);2026-12-06 守卫排除棱光(pen-2 有自己的
             finalTitle 区块,此处重复渲染导致页面出现两个
             「最终众筹价格」) ── */}
          {project.finalTitle && !project.finalImage && (
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title">
                {/* 2026-12-03 用户要求:标题下橙色短横线 */}
                <span className="lightbox__intro-title-accent">{project.finalTitle}</span>
              </h2>
            </section>
          )}
          {project.finalImages && project.finalImages.length > 0 && (
            <FurnCarousel key={`fin-${project.id}`} images={project.finalImages} />
          )}
          {/* 图16(2026-12-03 岩伐):横滚板块下,版心宽度 */}
          {project.finalImage16 && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.finalImage16}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.finalImage16), aspectRatio: getAspect(project.finalImage16) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.finalImage16)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}
          {/* 图13(2026-12-03 用户要求):横滚板块下,页面宽度全档贴边、
             响应式缩放(无圆角) */}
          {project.finalImage13 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.finalImage13}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.finalImage13), aspectRatio: getAspect(project.finalImage13) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.finalImage13)}
                sizes={SIZES.full}
              />
            </figure>
          )}


          {/* ── 问题剖析(2026-12-03 夹爪笔):四行字下居中大标题
             (2026-12-03 换成问句标题)→紧接图1(版心宽度)→图1 下
             四行问题描述;白底固定,文字/图片各自滚入 ── */}
          {project.problemTitle && (
            <section className="lightbox__intro-heading lightbox__problem-heading">
              <h2 className="lightbox__intro-title">
                <span className="lightbox__intro-title-accent">{project.problemTitle}</span>
              </h2>
            </section>
          )}
          {project.problemLines && project.problemLines.length > 0 && (
            <section className="lightbox__problem">
              {project.problemImage && (
                <figure className="lightbox__product-fig">
                  <img
                    src={project.problemImage}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.problemImage), aspectRatio: getAspect(project.problemImage) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.problemImage)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
              <div className="lightbox__furn-opening-note">
                {project.problemLines.map((line, i) => {
                  /* 2026-12-03 用户要求:冒号及冒号前四个字加粗 */
                  const idx = line.indexOf('：')
                  return (
                    <p key={i}>
                      {idx > -1 ? (
                        <>
                          <strong>{line.slice(0, idx + 1)}</strong>
                          {line.slice(idx + 1)}
                        </>
                      ) : (
                        line
                      )}
                    </p>
                  )
                })}
              </div>
            </section>
          )}

          {/* ── 夹持方案(2026-12-03 夹爪笔):问题描述下方居中大标题
             +图2(版心宽度)+图2 下居中一段小字;白底固定 ── */}
          {project.solutionTitle && (
            <section className="lightbox__intro-heading lightbox__problem-heading">
              <h2 className="lightbox__intro-title">
                <span className="lightbox__intro-title-accent">{project.solutionTitle}</span>
              </h2>
            </section>
          )}
          {project.solutionImage && (
            <section className="lightbox__solution">
              <figure className="lightbox__product-fig">
                <img
                  src={project.solutionImage}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.solutionImage), aspectRatio: getAspect(project.solutionImage) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.solutionImage)}
                  sizes={SIZES.board}
                />
              </figure>
              {project.solutionNote && (
                <div className="lightbox__furn-opening-note">
                  {project.solutionNote.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ── 如何使用(2026-12-03 夹爪笔):大标题(与上方小字、下方
             图3 间隙大一点,problem-heading 同档等距)+图3(版心宽度);
             白底固定,标题与图各自滚入 ── */}
          {project.howTitle && (
            <section className="lightbox__intro-heading lightbox__problem-heading">
              <h2 className="lightbox__intro-title">
                <span className="lightbox__intro-title-accent">{project.howTitle}</span>
              </h2>
            </section>
          )}
          {project.howImage && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.howImage}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.howImage), aspectRatio: getAspect(project.howImage) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.howImage)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}

          {/* ── CMF(2026-12-03 夹爪笔):大标题(与上下板块间隙大一点,
             problem-heading 同档等距)+图4/图5/图6 依次排列,每张版心
             宽度;白底固定,标题与图各自滚入 ──
             2026-12-03 加 cmfImages 守卫:此块只属于夹爪笔;陀螺灯
             的 CMF 用 cmfImage 单图,走前面的渲染块,避免重复标题 */}
          {project.cmfTitle && project.cmfImages && (
            <section className="lightbox__intro-heading lightbox__problem-heading">
              <h2 className="lightbox__intro-title">
                <span className="lightbox__intro-title-accent">{project.cmfTitle}</span>
              </h2>
            </section>
          )}
          {project.cmfImages && project.cmfImages.length > 0 && (
            <section className="lightbox__product lightbox__product--cmf">
              {project.cmfImages.map((src, i) => (
                <figure key={i} className="lightbox__product-fig">
                  <img
                    src={src}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(src), aspectRatio: getAspect(src) }}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(src)}
                    sizes={SIZES.board}
                  />
                </figure>
              ))}
            </section>
          )}

          {/* ── 使用人群差异化需求解读(棱光 pen-2 专属,2026-11-05 用户要求):
              首图(hero)下方黑底板块——中标题 + 图 1 版心宽,静态无动效 ── */}
          {project.id === 'pen-2' && <DemandReading />}

          {/* ── 色彩・材质・工艺 图文台阶滚动板块(pen-2 专属,2026-11-11):
              黑带标题钉住 + 6 阶左图右文交叉渐变,详见 CmfSteps ── */}
          {project.id === 'pen-2' && project.cmf && (
            <CmfSteps
              title={project.cmf.title}
              steps={project.cmf.steps}
              scrollContainerRef={scrollRef}
            />
          )}

          {/* ── 台阶滚动之后的整页大图(pen-2 专属,2026-11-13 用户要求:
              3-6 滚完后下一页面放图 4,页面大小=占满一屏)──
              深灰黑底衔接上方黑板块;静态无动效,reduced-motion 无需处理;
              2026-11-14 用户定稿:桌面 ≥1024 整页 100dvh cover 铺满;
              同日再改:<1024 完整 16:9 显示、页面宽度左右贴边、不裁切
              不压缩(见 Lightbox.css 媒体查询)。 ── */}
          {project.id === 'pen-2' && project.pageImage && (
            <section className="lightbox__page-image">
              <img
                src={project.pageImage}
                srcSet={getSrcSet(project.pageImage)}
                sizes={SIZES.full}
                alt="棱光钢笔渲染图"
                loading="lazy"
                decoding="async"
                style={getLqip(project.pageImage)
                  ? { backgroundImage: `url(${getLqip(project.pageImage)})`, backgroundSize: 'cover' }
                  : undefined}
              />
            </section>
          )}

          {/* ── 图 4 之后(2026-11-14 用户要求):半页黑底大标题
              「藏于方寸,落笔从容」居中;下方图 5 页面宽度左右贴边、
              响应式缩放、完整显示(静态无动效,四档同布局)── */}
          {project.id === 'pen-2' && project.pageImage2 && (
            <>
              <section className="lightbox__pen2-closing">
                <h2 className="lightbox__pen2-closing-title">
                  {/* 2026-11-29 用户要求:标题下同款橙色短横线 */}
                  <span className="lightbox__intro-title-accent">{project.closingTitle}</span>
                </h2>
              </section>
              <section className="lightbox__pen2-closing-image">
                <img
                  src={project.pageImage2}
                  srcSet={getSrcSet(project.pageImage2)}
                  sizes={SIZES.full}
                  alt="棱光钢笔收纳展示图"
                  loading="lazy"
                  decoding="async"
                  style={getLqip(project.pageImage2)
                    ? { backgroundImage: `url(${getLqip(project.pageImage2)})`, backgroundSize: 'cover' }
                    : undefined}
                />
              </section>
            </>
          )}

          {/* ── 图 5 之后(2026-11-15 用户要求):再来半页大标题「棱光」
              居中;图 6 版心宽度(2026-11-15 用户改:min(1400,vw−48)
              居中,响应式缩放、完整显示,静态无动效,四档同布局)── */}
          {project.id === 'pen-2' && project.pageImage3 && (
            <>
              <section className="lightbox__pen2-closing">
                <h2 className="lightbox__pen2-closing-title">
                  {/* 2026-11-29 用户要求:标题下同款橙色短横线 */}
                  <span className="lightbox__intro-title-accent">{project.closingTitle2}</span>
                </h2>
              </section>
              {/* ── 「棱光」标题与图 6 之间的小图 6-0(2026-11-15 用户要求):
                  居中,宽度比标题两个字大一点(标题 2 字≈2em,取 2.5em 同档缩放)── */}
              {project.midImage && (
                <section className="lightbox__pen2-mid">
                  <img
                    className="lightbox__pen2-mid-img"
                    src={project.midImage}
                    srcSet={getSrcSet(project.midImage)}
                    sizes="clamp(35px, 7vw, 90px)"
                    alt="棱光"
                    loading="lazy"
                    decoding="async"
                    style={getLqip(project.midImage)
                      ? { backgroundImage: `url(${getLqip(project.midImage)})`, backgroundSize: 'cover' }
                      : undefined}
                  />
                </section>
              )}
              <section className="lightbox__pen2-closing-image lightbox__pen2-closing-image--6">
                <img
                  src={project.pageImage3}
                  srcSet={getSrcSet(project.pageImage3)}
                  sizes={SIZES.board}
                  alt="棱光钢笔全貌展示图"
                  loading="lazy"
                  decoding="async"
                  style={getLqip(project.pageImage3)
                    ? { backgroundImage: `url(${getLqip(project.pageImage3)})`, backgroundSize: 'cover' }
                    : undefined}
                />
              </section>
              {/* ── 图 6 与视频 11 之间的小字(2026-11-15 用户要求):
                  黑底、居中对齐 ── */}
              {project.closingNote && (
                <section className="lightbox__pen2-note">
                  <p>{project.closingNote}</p>
                </section>
              )}
              {/* ── 图 6 下方视频 11(2026-11-15 用户要求):版心宽度、
                  与图 6 有间隔(现间隔由上方小字板块承担);黑底延续收尾区;
                  reduced-motion 不自动播 ── */}
              {project.closingVideo && (
                <section className="lightbox__pen2-closing-video">
                  <video
                    className="lightbox__pen2-closing-video-el"
                    src={project.closingVideo}
                    autoPlay={!reducedMotion}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-label="棱光钢笔视频"
                  />
                </section>
              )}
              {/* ── 视频 11 下方(2026-11-15 用户要求):大标题「钢笔拆解图」+
                  图 7;标题与图紧挨(8px),标题与视频留 clamp 间隙 ── */}
              {project.explodedImage && (
                <>
                  <h2 className="lightbox__pen2-explode-title">
                    {/* 2026-11-29 用户要求:标题下同款橙色短横线 */}
                    <span className="lightbox__intro-title-accent">{project.explodedTitle}</span>
                  </h2>
                  <section className="lightbox__pen2-explode-img-sec">
                    <img
                      className="lightbox__pen2-explode-img"
                      src={project.explodedImage}
                      srcSet={getSrcSet(project.explodedImage)}
                      sizes={SIZES.board}
                      alt="钢笔拆解图"
                      loading="lazy"
                      decoding="async"
                      style={getLqip(project.explodedImage)
                        ? { backgroundImage: `url(${getLqip(project.explodedImage)})`, backgroundSize: 'cover' }
                        : undefined}
                    />
                  </section>
                  {/* ── 图 7 下方继续放图 8(2026-11-15 用户要求):
                      版心宽度、圆角 8px、与图 7 留 clamp 间隙 ── */}
                  {project.image8 && (
                    <section className="lightbox__pen2-explode-img-sec lightbox__pen2-explode-img-sec--8">
                      <img
                        className="lightbox__pen2-explode-img lightbox__pen2-explode-img--8"
                        src={project.image8}
                        srcSet={getSrcSet(project.image8)}
                        sizes={SIZES.board}
                        alt="钢笔拆解图"
                        loading="lazy"
                        decoding="async"
                        style={getLqip(project.image8)
                          ? { backgroundImage: `url(${getLqip(project.image8)})`, backgroundSize: 'cover' }
                          : undefined}
                      />
                    </section>
                  )}
                  {/* ── 图 8 下方继续放图 9(2026-11-15 用户要求):
                      同版心宽度、圆角 8px、与图 8 留 clamp 间隙 ── */}
                  {project.image9 && (
                    <section className="lightbox__pen2-explode-img-sec lightbox__pen2-explode-img-sec--9">
                      <img
                        className="lightbox__pen2-explode-img lightbox__pen2-explode-img--9"
                        src={project.image9}
                        srcSet={getSrcSet(project.image9)}
                        sizes={SIZES.board}
                        alt="钢笔拆解图"
                        loading="lazy"
                        decoding="async"
                        style={getLqip(project.image9)
                          ? { backgroundImage: `url(${getLqip(project.image9)})`, backgroundSize: 'cover' }
                          : undefined}
                      />
                    </section>
                  )}
                  {/* ── 最后放图 10(2026-11-15 用户要求):白色背景;
                      上方大标题「最终众筹价格」与「钢笔拆解图」同款样式,
                      标题与图紧挨(8px) ── */}
                  {project.finalTitle && project.finalImage && (
                    <section className="lightbox__pen2-final-sec">
                      <h2 className="lightbox__pen2-final-title">{project.finalTitle}</h2>
                      <img
                        className="lightbox__pen2-final-img"
                        src={project.finalImage}
                        srcSet={getSrcSet(project.finalImage)}
                        sizes={SIZES.board}
                        alt="最终众筹价格"
                        loading="lazy"
                        decoding="async"
                        style={getLqip(project.finalImage)
                          ? { backgroundImage: `url(${getLqip(project.finalImage)})`, backgroundSize: 'cover' }
                          : undefined}
                      />
                    </section>
                  )}
                  {/* ── 图 10 下方放图 11(2026-11-15 用户要求):全屏
                      (与图 4 同规:桌面 100dvh cover 铺满,<1024 完整贴边) ── */}
                  {project.image11 && (
                    <section className="lightbox__pen2-full11">
                      <img
                        src={project.image11}
                        srcSet={getSrcSet(project.image11)}
                        sizes={SIZES.full}
                        alt="棱光钢笔"
                        loading="lazy"
                        decoding="async"
                        style={getLqip(project.image11)
                          ? { backgroundImage: `url(${getLqip(project.image11)})`, backgroundSize: 'cover' }
                          : undefined}
                      />
                    </section>
                  )}
                </>
              )}
            </>
          )}

          {/* ── ScrollWordReveal 图文联动滚动板块(卡片内第一个板块,2026-10-22)──
              左:固定图片区,与右栏文字共用同一 scrollYProgress,到达 snap 卡点
              一次性弹出切换(scale+fade,AnimatePresence 进出场),不随滚轮连续形变;
              右:逐词渐显。仅配置 scrollReveal 数据的卡片渲染(打火机首个使用)。 ── */}
          {project.scrollReveal && (
            <ScrollWordReveal
              text={project.scrollReveal.text}
              images={project.scrollReveal.images}
              kicker={project.scrollReveal.kicker}
              scrollContainerRef={scrollRef}
            />
          )}

          {/* ── 光视频板块(滚动文字板块之后,打火机专属,2026-10-22)──
              黑底;标题 + 循环视频铺满版心宽度 + 居中小字(三段)。
              2026-10-23 追加:小字最后一段下方全屏贴边大图(通栏、无圆角)。
              reduced-motion:视频不自动播放(preload 出首帧),关闭无限循环。 ── */}
          {project.scrollReveal?.followUp && (
            <section className="lightbox__light-demo">
              <div className="lightbox__light-demo-inner">
                <h2 className="lightbox__light-demo-title">
                  {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                  <span className="lightbox__intro-title-accent">{project.scrollReveal.followUp.heading}</span>
                </h2>
                <video
                  className="lightbox__light-demo-video"
                  src={project.scrollReveal.followUp.video}
                  autoPlay={!reducedMotion}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-label={project.scrollReveal.followUp.heading}
                />
                <p className="lightbox__light-demo-caption">
                  {project.scrollReveal.followUp.caption.split('\n').map((line, i) => (
                    <span className="lightbox__light-demo-caption-line" key={i}>{line}</span>
                  ))}
                </p>
              </div>
              {/* 全屏贴边大图:出 inner 作 section 直接子元素才能通栏(inner
                  有版心 1400 + 侧留白);figure 无默认左右 margin;图内下部分
                  叠两段小字(figcaption 绝对定位,图底纯黑白字可读) */}
              {project.scrollReveal.followUp.image && (
                <figure className="lightbox__light-demo-figure">
                  <img
                    src={project.scrollReveal.followUp.image}
                    srcSet={getSrcSet(project.scrollReveal.followUp.image)}
                    sizes={SIZES.full}
                    alt=""
                    className="lightbox__light-demo-full lqip-img"
                    style={lqStyle(project.scrollReveal.followUp.image)}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                  />
                  {project.scrollReveal.followUp.imageCaption && (
                    <figcaption className="lightbox__light-demo-figure-caption">
                      {project.scrollReveal.followUp.imageCaption.split('\n').map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </figcaption>
                  )}
                </figure>
              )}
              {/* 图 3(2026-10-23):版心宽 min(1400,vw−48) 居中,与上图
                  clamp(16,2.5vh,32) 间隙,圆角 8px(非贴边,全站圆角规则适用) */}
              {project.scrollReveal.followUp.image2 && (
                <figure className="lightbox__light-demo-figure2">
                  <img
                    src={project.scrollReveal.followUp.image2}
                    srcSet={getSrcSet(project.scrollReveal.followUp.image2)}
                    sizes={SIZES.board}
                    alt=""
                    className="lightbox__light-demo-img2 lqip-img"
                    style={lqStyle(project.scrollReveal.followUp.image2)}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                  />
                </figure>
              )}
              {/* 图 3 下方中号字(2026-10-23)+其下图 4:黑底白字居中;
                  图 4 任何设备都左右贴边(2026-11-14 用户改),无圆角 */}
              {project.scrollReveal.followUp.quote && (
                <p className="lightbox__light-demo-quote">{project.scrollReveal.followUp.quote}</p>
              )}
              {project.scrollReveal.followUp.image3 && (
                <figure className="lightbox__light-demo-figure3">
                  <img
                    src={project.scrollReveal.followUp.image3}
                    srcSet={getSrcSet(project.scrollReveal.followUp.image3)}
                    sizes={SIZES.full}
                    alt=""
                    className="lightbox__light-demo-img3 lqip-img"
                    style={lqStyle(project.scrollReveal.followUp.image3)}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                  />
                  {/* 2026-11-29 用户要求:图4 页面左边二分之一居中处叠
                     大标题(中心 = 页面 25% 处) */}
                  {project.scrollReveal.followUp.image3Title && (
                    <figcaption className="lightbox__light-demo-fig3-title">
                      {project.scrollReveal.followUp.image3Title.map((line, i) => (
                        <span key={i}>{line}</span>
                      ))}
                    </figcaption>
                  )}
                </figure>
              )}
              {/* 图 5(2026-10-23):图 4 下方版心宽图。
                  2026-11-29 用户要求:图顶小字「每一毫米都有其职责。」
                  改为大标题档并加橙色短横线(置于图 5 上方居中) */}
              {project.scrollReveal.followUp.image4Caption && (
                <h2 className="lightbox__light-demo-title lightbox__light-demo-figure4-title">
                  <span className="lightbox__intro-title-accent">{project.scrollReveal.followUp.image4Caption}</span>
                </h2>
              )}
              {project.scrollReveal.followUp.image4 && (
                <figure className="lightbox__light-demo-figure4">
                  <img
                    src={project.scrollReveal.followUp.image4}
                    srcSet={getSrcSet(project.scrollReveal.followUp.image4)}
                    sizes={SIZES.board}
                    alt=""
                    className="lightbox__light-demo-img4 lqip-img"
                    style={lqStyle(project.scrollReveal.followUp.image4)}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                  />
                </figure>
              )}
              {/* 图 6(2026-10-23):图 5 下方,左右贴住网页两边(全屏贴边无圆角) */}
              {project.scrollReveal.followUp.image5 && (
                <figure className="lightbox__light-demo-figure5">
                  <img
                    src={project.scrollReveal.followUp.image5}
                    srcSet={getSrcSet(project.scrollReveal.followUp.image5)}
                    sizes={SIZES.full}
                    alt=""
                    className="lightbox__light-demo-full5 lqip-img"
                    style={lqStyle(project.scrollReveal.followUp.image5)}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                  />
                </figure>
              )}
            </section>
          )}

          {/* ── Opening statement — 开场白叠放在全幅大图上端 + 上下渐变 ──
              全幅图不参与滚动触发(reveal 只挂在文字上),左右铺满的
              图片始终直显;未来新增全幅图沿用此约定 + DENY_SELECTORS 兜底 ── */}
          {project.statement && (
            <section className={`lightbox__statement${project.id === 'pendant-1' ? ' lightbox__statement--dark-tail' : ''}`}>
              {project.statement.image ? (
                <div className="lightbox__statement-img-wrap">
                  <p className="lightbox__statement-text" data-reveal>{project.statement.text}</p>
                  <img
                    src={project.statement.image}
                    alt=""
                    className="lightbox__statement-img lqip-img"
                    style={lqStyle(project.statement.image)}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.statement.image)}
                    sizes={SIZES.full}
                  />
                </div>
              ) : (
                <p className="lightbox__statement-text" data-reveal>{project.statement.text}</p>
              )}
            </section>
          )}

          {/* ── 亮度衰减图表(氚管灯专属):statement 图下方白色区块 ── */}
          {project.id === 'pendant-1' && (
            <BrightnessCharts />
          )}

          {/* ── Detail sections — hidden for minimal projects ── */}
          {!project.minimal && (<>
          {/* ── Research — only for projects that provide research data ── */}
          {project.research && project.research.length > 0 && (
            <div className={`lightbox__research-group${project.goalImage ? ' lightbox__research-group--goal' : ''}`}>
              {project.research.map((item, i) => {
                const images = (item.images || []).filter((img) => img.src)
                return (
                item.goal ? (
                  <section className={`lightbox__goal${project.goalImage ? ' lightbox__goal--image' : ''}`} key={i} data-reveal>
                    <h3 className="lightbox__goal-title">{item.goal.heading}</h3>
                    {item.goal.text && (
                      <p className="lightbox__goal-text">{highlightWords(item.goal.text, item.goal.highlights)}</p>
                    )}
                  </section>
                ) : item.pest ? (
                  <Pest key={i} pest={item.pest} />
                ) : item.layout === 'narrative' ? (
                  <Narrative key={i} narrative={item.narrative} />
                ) : (
                <section className="lightbox__research" key={i} data-reveal>
                <div className={`lightbox__research-inner${item.layout ? ` lightbox__research-inner--${item.layout}` : ''}`}>
                  {/* Text block */}
                  <div className="lightbox__insight-text">
                    {item.label && <p className="lightbox__insight-label">{item.label}</p>}
                    <p className="lightbox__insight">{item.insight || item.title}</p>
                    {item.caption && <p className={`lightbox__insight-caption${item.captionNowrap ? ' lightbox__insight-caption--nowrap' : ''}`}>{item.caption}</p>}
                  </div>
                  {/* Image block */}
                  {images.length > 0 && (
                    <div className={`lightbox__insight-images${images.length >= 2 ? ' lightbox__insight-images--pair' : ' lightbox__insight-images--single'}`}>
                      {images.map((img, j) => (
                        <div key={j} className={`lightbox__insight-img lightbox__insight-img--${img.ratio || 'wide'}${img.fit ? ` lightbox__insight-img--${img.fit}` : ''}`}>
                          <img
                            src={img.src}
                            alt=""
                            className="lightbox__img lqip-img"
                            style={lqStyle(img.src)}
                            loading="lazy"
                            decoding="async"
                            onLoad={markLoaded}
                            onError={markLoaded}
                            ref={loadedRef}
                            srcSet={getSrcSet(img.src)}
                            sizes={SIZES.wide}
                            {...(img.w && img.h ? { width: img.w, height: img.h } : {})}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
                )
              )
            })}
            </div>
          )}

          {/* 图5-1(2026-11-29 用户要求):钢笔式毛笔「目标」小字下方,
             版心宽度;与下方图6 留一点间隙 */}
          {project.goalImage && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--core lightbox__intro-figure--goal">
              <img
                src={project.goalImage}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.goalImage), aspectRatio: getAspect(project.goalImage) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.goalImage)}
                sizes={SIZES.board}
              />
            </figure>
          )}

          {/* ── Design Question ── 灰色底板块:背景固定静止不参与动效,
              只文字滚入触发(2026-11-07 用户要求,全局规则) ── */}
          {project.designQuestion && (
            <section className="lightbox__design-question">
              <div className="lightbox__design-question-inner" data-reveal>
                <p className="lightbox__design-question-text">
                  {(() => {
                    const { text, highlights } = project.designQuestion
                    if (!highlights || highlights.length === 0) return text
                    const pattern = highlights.map(h => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
                    const regex = new RegExp(`(${pattern})`, 'g')
                    const parts = text.split(regex)
                    return parts.map((part, i) =>
                      highlights.includes(part)
                        ? <span key={i} className="lightbox__design-question-highlight">{part}</span>
                        : part
                    )
                  })()}
                </p>
              </div>
            </section>
          )}

          {/* ── Design Process — only for projects that provide a process image ──
              展开区块内的三个空槽已随「删除卡片内空白内容」移除(2026-10-22),
              后续补上真实过程图时再恢复展开结构;
              2026-12-11 用户要求:点击展开后背景图与按钮板块整体消失,
              展开内容直接衔接上方大标题「如何设计一款更安静、更安全的
              擦窗机?」 */}
          {project.processImage && (
            <section className={`lightbox__process${processExpanded ? ' lightbox__process--collapsed' : ''}`} aria-hidden={processExpanded}>
              <div className="lightbox__process-inner">
                {/* 背景图(图 11):只图滚入触发,灰色板块背景固定静止
                    (2026-11-07 用户要求,全局规则);展开按钮不参与动效 */}
                <div className="lightbox__process-img-wrap" data-reveal>
                  <img src={project.processImage} alt="" className="lightbox__img" loading="lazy" decoding="async" srcSet={getSrcSet(project.processImage)} sizes={SIZES.wide} />
                </div>
              </div>
              {/* ── 展开显示完整过程(2026-11-07 用户要求,当天两改):按钮
                  浮在bg.png(图 11)上,圆心钉在图 11 消失线上(图片被底部
                  渐变带遮住的起始线,位置见 Lightbox.css --process-fade),
                  不占独立板块、不撑开任何间距——背景板块与下方板块直接
                  相连;点击一次性展开背景图之后的其余内容(两张图,src 为
                  空时渲染浅灰虚线占位槽,后续用户替换真实文件)。现有内容
                  (首图/调研/设计问题/背景图)全部保持直接展示,不收
                  起。展开为点击驱动的一次性交互,非滚动动效;四档同布局;
                  reduced-motion 下箭头弹跳停、展开过渡瞬时(见 Lightbox.css)。 ── */}
              {project.processImages?.length > 0 && !processExpanded && (
                <div className="lightbox__process-toggle">
                  <button
                    type="button"
                    className="lightbox__process-expand"
                    onClick={() => setProcessExpanded(true)}
                    aria-label="展开显示完整过程"
                  >
                    <svg className="lightbox__process-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                  <span className="lightbox__process-text">展开显示完整过程</span>
                </div>
              )}
            </section>
          )}

          {/* ── 展开内容槽位:背景板块与下方板块之间,收起态高 0 不占位,
              展开后把下方板块顺推下去 ── */}
          {project.processImages && project.processImages.length > 0 && (
            <div
              className={`lightbox__process-slots${processExpanded ? ' lightbox__process-slots--expanded' : ''}`}
              aria-hidden={!processExpanded}
            >
              <div className="lightbox__process-inner">
                {project.processImages.map((src, i) => (
                  <figure className="lightbox__process-slot" key={i}>
                    {src ? (
                      <img
                        src={src}
                        alt=""
                        className="lightbox__img lqip-img"
                        style={lqStyle(src)}
                        loading="lazy"
                        decoding="async"
                        onLoad={markLoaded}
                        onError={markLoaded}
                        ref={loadedRef}
                        srcSet={getSrcSet(src)}
                        sizes={SIZES.board}
                      />
                    ) : (
                      <div className="lightbox__process-slot-ph" aria-hidden="true" />
                    )}
                  </figure>
                ))}
              </div>
              {/* 图6+小字描述(2026-12-11 擦窗机器人):在展开内容里
                 (展开后才显示);图6 页面宽度全档贴边(出 inner 直接
                 挂在 slots 容器下,不随 inner 版心收窄) */}
              {project.robotImage6 && (
                <figure className="lightbox__intro-figure">
                  <img
                    src={project.robotImage6}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.robotImage6), aspectRatio: getAspect(project.robotImage6) }}
                    loading="eager"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.robotImage6)}
                    sizes={SIZES.full}
                  />
                </figure>
              )}
              {project.robotImage6Note && (
                <section className="lightbox__product">
                  <p className="lightbox__product-note-center">{project.robotImage6Note}</p>
                </section>
              )}
              {/* 图7(2026-12-11 擦窗机器人):小字下,页面宽度全档贴边,
                 同样在展开内容里 */}
              {project.robotImage7 && (
                <figure className="lightbox__intro-figure">
                  <img
                    src={project.robotImage7}
                    alt=""
                    className="lqip-img"
                    style={{ ...lqStyle(project.robotImage7), aspectRatio: getAspect(project.robotImage7) }}
                    loading="eager"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.robotImage7)}
                    sizes={SIZES.full}
                  />
                </figure>
              )}
            </div>
          )}

          {/* 图7 后:居中大标题+图8(版心宽度;2026-12-11 擦窗机器人):
             展开前位于「展开显示完整过程」板块下方,展开后图4-7 展
             出,标题与图8 始终在图7 之后;标题与图8 同属一个板块,
             下间隙缩小(furn-oak 档) */}
          {project.robotTitle8 && (
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              {/* 2026-12-11 用户要求:标题下橙色短横线 */}
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.robotTitle8}</span></h2>
            </section>
          )}
          {project.robotImage8 && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig">
                <img
                  src={project.robotImage8}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.robotImage8), aspectRatio: getAspect(project.robotImage8) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.robotImage8)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}

          {/* 图8 下:图9(页面宽度全档贴边;2026-12-11 擦窗机器人);
             图内左侧三分之一垂直居中叠小字描述(白底图上黑字,
             与羽毛钢笔图5 图内小字同款处理) */}
          {project.robotImage9 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--note">
              <img
                src={project.robotImage9}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.robotImage9), aspectRatio: getAspect(project.robotImage9) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.robotImage9)}
                sizes={SIZES.full}
              />
              {project.robotImage9Note && (
                <div className="lightbox__note-third-left">{project.robotImage9Note}</div>
              )}
            </figure>
          )}

          {/* 图9 下:图10(页面宽度全档贴边;2026-12-11 擦窗机器人);
             与图9 之间保留常规间隙;图内左侧二分之一垂直居中叠
             小字描述(与图9 图内小字同款) */}
          {project.robotImage10 && (
            <figure className="lightbox__intro-figure lightbox__intro-figure--note">
              <img
                src={project.robotImage10}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.robotImage10), aspectRatio: getAspect(project.robotImage10) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.robotImage10)}
                sizes={SIZES.full}
              />
              {project.robotImage10Note && (
                <div className="lightbox__note-half-left">{project.robotImage10Note}</div>
              )}
            </figure>
          )}

          {/* 图10 下:居中大标题+图11(版心宽度+底阴影浮起)+图11 下
             居中小字描述(2026-12-11 擦窗机器人);标题与图11 间距按
             常规大标题档 */}
          {project.robotTitle11 && (
            /* 2026-12-11 用户要求:标题与图11 间隙小一点(furn-oak 档);
               同日:标题下橙色短横线 */
            <section className="lightbox__intro-heading lightbox__furn-oak-heading">
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.robotTitle11}</span></h2>
            </section>
          )}
          {project.robotImage11 && (
            <section className="lightbox__product">
              <figure className="lightbox__product-fig lightbox__product-fig--shadow">
                <img
                  src={project.robotImage11}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.robotImage11), aspectRatio: getAspect(project.robotImage11) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.robotImage11)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}
          {project.robotImage11Note && (
            <section className="lightbox__product">
              <p className="lightbox__product-note-center">{project.robotImage11Note}</p>
            </section>
          )}

          {/* 图11 小字下:图12(页面宽度全档贴边)+图12 下居中小字
             描述(2026-12-11 擦窗机器人) */}
          {project.robotImage12 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.robotImage12}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.robotImage12), aspectRatio: getAspect(project.robotImage12) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.robotImage12)}
                sizes={SIZES.full}
              />
            </figure>
          )}
          {project.robotImage12Note && (
            /* 2026-12-11 用户要求:与上图之间间隙大一点(--spaced-top 档) */
            <section className="lightbox__product lightbox__product--spaced-top">
              <p className="lightbox__product-note-center">{project.robotImage12Note}</p>
            </section>
          )}

          {/* 收尾:图13(页面宽度全档贴边;2026-12-11 擦窗机器人) */}
          {project.robotImage13 && (
            <figure className="lightbox__intro-figure">
              <img
                src={project.robotImage13}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.robotImage13), aspectRatio: getAspect(project.robotImage13) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.robotImage13)}
                sizes={SIZES.full}
              />
            </figure>
          )}

          {/* ── Full-page image (目标下方全景图) — 铺满整页的全幅大图 ──
              全幅图不参与滚动触发,始终直显(与 statement 图同一约定)。
              2026-11-26 用户要求(钢笔式毛笔图6):fullPageImageFull 时
              改为页面宽度全档贴边、自然比例(替代 100vh 裁切) ── */}
          {project.fullPageImage && (project.fullPageImageFull ? (
            <figure className="lightbox__intro-figure">
              <img
                src={project.fullPageImage}
                alt=""
                className="lqip-img"
                style={{ ...lqStyle(project.fullPageImage), aspectRatio: getAspect(project.fullPageImage) }}
                loading="eager"
                decoding="async"
                onLoad={markLoaded}
                onError={markLoaded}
                ref={loadedRef}
                srcSet={getSrcSet(project.fullPageImage)}
                sizes={SIZES.full}
              />
            </figure>
          ) : (
            <section className="lightbox__fullpage">
              <img src={project.fullPageImage} alt="" className="lightbox__fullpage-img lqip-img" style={lqStyle(project.fullPageImage)} loading="eager" decoding="async" onLoad={markLoaded} onError={markLoaded} ref={loadedRef} srcSet={getSrcSet(project.fullPageImage)} sizes={SIZES.full} />
            </section>
          ))}

          {/* ── 产品解读(2026-11-29 用户要求,钢笔式毛笔图6 下):居中大标题
             「产品解读」(25vh 大留白标题档,手机按常设规则缩为小间隙)+
             居中小标题(紧贴下图)+版心宽度图 ── */}
          {/* 图6 下、产品解读标题上插一张图6-0(2026-11-29 用户要求):
             版心宽度+外缘轻微阴影(浮起感)+与上下留一定间隙 */}
          {project.productImage0 && (
            <section className="lightbox__product0">
              <figure className="lightbox__product0-fig">
                <img
                  src={project.productImage0}
                  alt=""
                  className="lqip-img"
                  style={{ ...lqStyle(project.productImage0), aspectRatio: getAspect(project.productImage0) }}
                  loading="lazy"
                  decoding="async"
                  onLoad={markLoaded}
                  onError={markLoaded}
                  ref={loadedRef}
                  srcSet={getSrcSet(project.productImage0)}
                  sizes={SIZES.board}
                />
              </figure>
            </section>
          )}
          {project.productTitle && (
            /* 2026-11-29 用户调整:间隙先缩小(13vh/5vh)再回大一点——
               取中间档 18vh/9vh(原 25vh/25vh 与 13vh/5vh 之间) */
            <section className="lightbox__intro-heading lightbox__product-heading">
              <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.productTitle}</span></h2>
            </section>
          )}
          {project.productItems && project.productItems.length > 0 && (
            <section className="lightbox__product">
              {/* 2026-11-29 用户要求:解读条目(1-5 同档标题字号,标题紧贴
                 下图,图版心宽度;标题与图分别自带 reveal,白色背景
                 板块固定) */}
              {project.productItems.map((it, i) => (
                <Fragment key={i}>
                  <h2 className={`lightbox__product-sub${i > 0 ? ' lightbox__product-sub--gap' : ''}`}>{it.sub}</h2>
                  {/* 2026-11-29 用户要求:标题下居中小字描述(如 3.搁笔功能设计) */}
                  {it.note && (
                    <div className="lightbox__furn-opening-note">
                      {it.note.map((line, j) => (
                        <p key={j}>{line}</p>
                      ))}
                    </div>
                  )}
                  {it.image && (
                    <figure className="lightbox__product-fig">
                      <img
                        src={it.image}
                        alt=""
                        className="lqip-img"
                        style={{ ...lqStyle(it.image), aspectRatio: getAspect(it.image) }}
                        loading="lazy"
                        decoding="async"
                        onLoad={markLoaded}
                        onError={markLoaded}
                        ref={loadedRef}
                        srcSet={getSrcSet(it.image)}
                        sizes={SIZES.board}
                      />
                    </figure>
                  )}
                </Fragment>
              ))}
            </section>
          )}

          {/* ── Showcase — only for projects that provide showcase items ──
              无 showcase 数据的卡片原先渲染 3 个空占位块,已随
              「删除卡片内空白内容」移除(2026-10-22) */}
          {project.showcase && project.showcase.length > 0 && (
            <section className="lightbox__showcase">
              <div className="lightbox__showcase-inner">
                <div className="lightbox__showcase-grid" data-reveal-group data-reveal-once>
                  {project.showcase.map((item, i) => {
                    // Video + text: split layout — video left, text right
                    if (item?.type === 'video' && item.src && (item.title || item.text)) {
                      return (
                        <div key={i} className="lightbox__showcase-split">
                          <div className="lightbox__showcase-video-box">
                            <video
                              className="lightbox__showcase-video"
                              data-src={item.src}
                              poster={posterFor(item.src)}
                              preload="metadata"
                              muted
                              loop
                              playsInline
                              onLoadedData={paintFirstFrame}
                            />
                          </div>
                          <div className="lightbox__showcase-text">
                            {item.title && <h3 className="lightbox__showcase-text-title">{item.title}</h3>}
                            {item.text && item.text.split('\n').map((line, i) => (
                              <p key={i} className="lightbox__showcase-text-body">{line}</p>
                            ))}
                          </div>
                        </div>
                      )
                    }
                    if (item?.type === 'video' && item.src) {
                      return (
                        <div key={i} className="lightbox__showcase-img">
                          <video
                            className="lightbox__showcase-video"
                            data-src={item.src}
                            poster={posterFor(item.src)}
                            preload="metadata"
                            muted
                            loop
                            playsInline
                            onLoadedData={paintFirstFrame}
                          />
                        </div>
                      )
                    }
                    if (item?.src) {
                      return (
                        <div key={i} className="lightbox__showcase-img">
                          <img src={item.src} alt="" className="lightbox__img lqip-img" style={lqStyle(item.src)} loading="lazy" decoding="async" onLoad={markLoaded} onError={markLoaded} ref={loadedRef} srcSet={getSrcSet(item.src)} sizes={SIZES.wide} />
                        </div>
                      )
                    }
                    return null
                  })}
                </div>
              </div>
            </section>
          )}

          {/* ── 短小精悍(2026-10-23):showcase 下方白底板块——大标题 +
              7/8 两图并排,两张合计版心宽 min(1400,vw−48),圆角 8px ── */}
          {project.compact && project.compact.images?.length > 0 && (
            <section className="lightbox__compact">
              <div className="lightbox__compact-inner">
                {project.compact.heading && (
                  <h2 className="lightbox__compact-title">
                    {/* 2026-11-29 用户要求:标题下橙色短横线 */}
                    <span className="lightbox__intro-title-accent">{project.compact.heading}</span>
                  </h2>
                )}
                <div className="lightbox__compact-grid">
                  {project.compact.images.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt=""
                      className="lightbox__compact-img lqip-img"
                      style={lqStyle(src)}
                      loading="lazy"
                      decoding="async"
                      onLoad={markLoaded}
                      onError={markLoaded}
                      ref={loadedRef}
                      srcSet={getSrcSet(src)}
                      sizes={SIZES.half}
                    />
                  ))}
                </div>
                {/* 图 9(2026-10-23):7/8 下方版心全宽图,左下角叠一行小字 */}
                {project.compact.image9 && (
                  <figure className="lightbox__compact-figure9">
                    <img
                      src={project.compact.image9}
                      alt=""
                      className="lightbox__compact-img9 lqip-img"
                      style={lqStyle(project.compact.image9)}
                      loading="lazy"
                      decoding="async"
                      onLoad={markLoaded}
                      onError={markLoaded}
                      ref={loadedRef}
                      srcSet={getSrcSet(project.compact.image9)}
                      sizes={SIZES.board}
                    />
                    {project.compact.image9Caption && (
                      <figcaption className="lightbox__compact-figure9-caption">
                        {project.compact.image9Caption}
                      </figcaption>
                    )}
                  </figure>
                )}
                {/* 图 10-13(2026-10-24):图 9 下方两行四图(2×2),与 7/8/9 统一
                    小缝隙;每图悬停轻微放大(transform-only,触屏 :active 等价、
                    reduced-motion 关闭——动效响应式规范 v1) */}
                {project.compact.images2?.length > 0 && (
                  <div className="lightbox__compact-grid2">
                    {project.compact.images2.map((src, i) => (
                      <figure key={i} className="lightbox__compact-figure2x2">
                        <img
                          src={src}
                          alt=""
                          className="lightbox__compact-img2x2 lqip-img"
                          style={lqStyle(src)}
                          loading="lazy"
                          decoding="async"
                          onLoad={markLoaded}
                          onError={markLoaded}
                          ref={loadedRef}
                          srcSet={getSrcSet(src)}
                          sizes={SIZES.half}
                        />
                      </figure>
                    ))}
                  </div>
                )}
                {/* 图 10-13 与视频 5 之间说明段(2026-11-07 用户要求):
                    居中对齐、普通字档、两行文案(pre-line 换行) */}
                {project.compact.images2Note && (
                  <p className="lightbox__compact-grid2-note">{project.compact.images2Note}</p>
                )}
                {/* 视频 5(2026-10-23):图 9 下方版心全宽,一直循环播放;
                    reduced-motion 时不自动播(规范 v1),首帧仍显示 */}
                {project.compact.video && (
                  <div className="lightbox__compact-video-box">
                    <video
                      className="lightbox__compact-video"
                      src={project.compact.video}
                      poster={posterFor(project.compact.video)}
                      autoPlay={!reducedMotion}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onLoadedData={paintFirstFrame}
                    />
                  </div>
                )}
                {/* 视频6(2026-11-18 用户要求):视频5 下方,页面宽度通栏
                    贴边(非版心),与视频5 行为一致 */}
                {project.compact.video2 && (
                  <div className="lightbox__compact-video2-box">
                    <video
                      className="lightbox__compact-video2"
                      src={project.compact.video2}
                      poster={posterFor(project.compact.video2)}
                      autoPlay={!reducedMotion}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onLoadedData={paintFirstFrame}
                    />
                  </div>
                )}
                {/* 图 16(2026-11-11 用户要求):视频 5 下方版心宽大图,
                    上方大标题「最终众筹价格」——与钢笔式毛笔 trailing 标题
                    同款样式(复用同两个类,字体/字号/字重/橙色下划线一致) */}
                {project.compact.image16 && (
                  <>
                    {project.compact.image16Title && (
                      <h2 className="lightbox__finalstack-trailing-title lightbox__compact-price-title" data-reveal>
                        <span className="lightbox__finalstack-title-text">{project.compact.image16Title}</span>
                      </h2>
                    )}
                    <figure className="lightbox__compact-figure16">
                      <img
                        src={project.compact.image16}
                        alt=""
                        className="lightbox__compact-img16 lqip-img"
                        style={lqStyle(project.compact.image16)}
                        loading="lazy"
                        decoding="async"
                        onLoad={markLoaded}
                        onError={markLoaded}
                        ref={loadedRef}
                        srcSet={getSrcSet(project.compact.image16)}
                        sizes={SIZES.board}
                      />
                    </figure>
                  </>
                )}
              </div>
              {/* 图 15/14(2026-10-24 改):视频 5 下方全屏贴边大图,15 在上、火焰图
                  14 在下,两张叠放(--fade-h/2 重叠),15 内渐变黑遮罩压在交界处:
                  上透明→中间纯黑→下透明,上图底隐入下图顶,无边框无间隙;
                  出 inner 作 section 直接子元素,贴边无圆角(同 2-1/图2 先例),
                  LQIP + 懒加载 + aspect-ratio 防 CLS */}
              {project.compact.image15 && (
                <figure className="lightbox__compact-figure15">
                  <img
                    src={project.compact.image15}
                    alt=""
                    className="lightbox__compact-img15 lqip-img"
                    style={lqStyle(project.compact.image15)}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.compact.image15)}
                    sizes={SIZES.board}
                  />
                  {/* 融合渐变遮罩:15 底与 14 顶的交界渐变黑(纯 CSS,无 JS) */}
                  <div className="lightbox__compact-fade" aria-hidden="true" />
                </figure>
              )}
              {project.compact.image14 && (
                <figure className="lightbox__compact-figure14">
                  <img
                    src={project.compact.image14}
                    alt=""
                    className="lightbox__compact-img14 lqip-img"
                    style={lqStyle(project.compact.image14)}
                    loading="lazy"
                    decoding="async"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(project.compact.image14)}
                    sizes={SIZES.board}
                  />
                </figure>
              )}
            </section>
          )}

          {/* ── Final showcase — sticky stacking cards (FinalStack), between
              the feature videos and the closing image. Each card is the same
              size as the showcase module above; cards slide out one by one
              on scroll, the covered one shrinking as the next lands.
              2026-11-29 钢笔式毛笔(carousel:true):改为可编辑家具同款
              横滚轮播(标题+图片板块+下方按钮/导览点+鼠标拖拽切换),
              收尾图(最终众筹价格+7.png)保留在轮播之后 ── */}
          {project.finalGrid && project.finalGrid.images?.length > 0 && (
            project.finalGrid.carousel ? (
              <>
                <section className="lightbox__intro-heading lightbox__furn-oak-heading">
                  <h2 className="lightbox__intro-title"><span className="lightbox__intro-title-accent">{project.finalGrid.title}</span></h2>
                </section>
                <FurnCarousel
                  key={`fin-${project.id}`}
                  images={project.finalGrid.images.map((img) => (typeof img === 'string' ? img : img.src))}
                />
                {/* 2026-11-29 用户要求:轮播与「最终众筹价格」之间插入
                   图color(版心宽度);白底固定,图自带 reveal */}
                {project.finalGrid.colorImage && (
                  <section className="lightbox__final-color">
                    <figure className="lightbox__product-fig">
                      <img
                        src={project.finalGrid.colorImage}
                        alt=""
                        className="lqip-img"
                        style={{ ...lqStyle(project.finalGrid.colorImage), aspectRatio: getAspect(project.finalGrid.colorImage) }}
                        loading="lazy"
                        decoding="async"
                        onLoad={markLoaded}
                        onError={markLoaded}
                        ref={loadedRef}
                        srcSet={getSrcSet(project.finalGrid.colorImage)}
                        sizes={SIZES.board}
                      />
                    </figure>
                  </section>
                )}
                {project.finalGrid.trailingImage && (
                  <section className="lightbox__finalstack-trailing">
                    {project.finalGrid.trailingTitle && (
                      <h2 className="lightbox__finalstack-trailing-title" data-reveal>
                        <span className="lightbox__finalstack-title-text">{project.finalGrid.trailingTitle}</span>
                      </h2>
                    )}
                    <img
                      src={project.finalGrid.trailingImage}
                      alt=""
                      className="lightbox__finalstack-trailing-img lqip-img"
                      style={lqStyle(project.finalGrid.trailingImage)}
                      loading="lazy"
                      decoding="async"
                      fetchPriority="low"
                      onLoad={markLoaded}
                      onError={markLoaded}
                      ref={loadedRef}
                      srcSet={getSrcSet(project.finalGrid.trailingImage)}
                      sizes={SIZES.board}
                    />
                  </section>
                )}
              </>
            ) : (
              <FinalStack images={project.finalGrid.images} title={project.finalGrid.title} trailingTitle={project.finalGrid.trailingTitle} trailingImage={project.finalGrid.trailingImage} />
            )
          )}

          {/* ── Closing images — full-bleed at their own aspect ratio, after
              everything else the project has to say. These are kept at full
              resolution (no downscaling, no lossy re-encode), so they are heavy;
              lazy loading keeps that weight out of the page's initial load — the
              file is only fetched once the reader is near the bottom. ── */}
          {project.endImages?.length > 0 && (
            <section className="lightbox__endimages">
              {project.endImages.map((img, i) => {
                // Entries are either a plain path or { src, w, h }. Carrying the
                // pixel dimensions lets the browser reserve the right amount of
                // space up front — without them the section is 0px tall until the
                // file lands, and the footer jumps down by a full image height.
                const src = typeof img === 'string' ? img : img.src
                const dim = typeof img === 'string' ? {} : { width: img.w, height: img.h }
                return (
                  <img
                    key={i}
                    src={src}
                    alt=""
                    className="lightbox__endimages-img lqip-img"
                    style={lqStyle(src)}
                    loading="lazy"
                    decoding="async"
                    fetchPriority="low"
                    onLoad={markLoaded}
                    onError={markLoaded}
                    ref={loadedRef}
                    srcSet={getSrcSet(src)}
                    sizes={SIZES.full}
                    {...dim}
                  />
                )
              })}
            </section>
          )}

          </>)}

          {/* Footer spacer — 产品名字常驻,不参与滚动触发(用户要求) */}
          <div className="lightbox__footer">
            <p className="lightbox__footer-text">{project.title} · Industrial Design</p>
          </div>

          {/* ── Related Works Carousel ── */}
          {N > 1 && (
            <section className="lightbox__related">
              <div className="lightbox__related-inner">
                {/* 旋转木马区标题与产品名一样常驻,不参与滚动触发(用户要求) */}
                <h2 className="lightbox__section-heading">浏览其他作品</h2>
                <div className="lightbox__related-carousel">
                  <RelatedCarousel
                    key={project.id}
                    projects={projects}
                    initialIndex={typeof relatedCenterIdx === 'number' ? Math.min(relatedCenterIdx, Math.max(projects.length - 1, 0)) : 0}
                    onSelect={handleNavigate}
                  />
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

export default Lightbox
