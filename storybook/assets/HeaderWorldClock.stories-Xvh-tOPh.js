import{j as t}from"./iframe-wOQ48tvl.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-Bk2zO1OH.js";import{w as l}from"./appWrappers-CF6AJZZu.js";import{H as a}from"./Header-JVJFBZTj.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-BvZcgqvF.js";import"./Grid-BJdWZwH0.js";import"./Link-DhqErVGE.js";import"./index-oMz7W1BC.js";import"./lodash-CYjOpXtz.js";import"./useApp-BOCE9ydC.js";import"./index-BQPcki5D.js";import"./useAnalytics-CBz6ZGmL.js";import"./makeStyles-B7eErhJf.js";import"./WebStorage-D3l9sPL9.js";import"./useAsync-DgF2PmQD.js";import"./useMountedState-Dy6GbmhR.js";import"./componentData-BcWl7vBh.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-C1NJvvu8.js";import"./useIsomorphicLayoutEffect-DdgkroGM.js";import"./openLink-BAlh8m2g.js";import"./BUIProvider-DMpK2Npp.js";import"./Helmet-CNd06yqh.js";import"./Box-CVdVL-Lf.js";import"./styled-3QvkomJy.js";import"./Breadcrumbs-DfiN0Uv2.js";import"./index-B9sM2jn7.js";import"./Popover-Bhe7QXE1.js";import"./Modal-Bob68Z4W.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CawPsB7z.js";import"./List-CwcmxN3u.js";import"./ListContext-CLpcAUcu.js";import"./ListItem-DTp-36bR.js";import"./Page-CQFPvBGE.js";import"./useMediaQuery-DNFFIKcb.js";import"./Tooltip-CfVvWnqi.js";import"./Popper-CKqDyIjE.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
  const clockConfigs: ClockConfig[] = [{
    label: 'NYC',
    timeZone: 'America/New_York'
  }, {
    label: 'UTC',
    timeZone: 'UTC'
  }, {
    label: 'STO',
    timeZone: 'Europe/Stockholm'
  }, {
    label: 'TYO',
    timeZone: 'Asia/Tokyo'
  }];
  const timeFormat: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  };
  return <Header title="Header World Clock" pageTitleOverride="Home">
      <HeaderWorldClock clockConfigs={clockConfigs} customTimeFormat={timeFormat} />
    </Header>;
}`,...e.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`() => {
  const clockConfigs: ClockConfig[] = [{
    label: 'NYC',
    timeZone: 'America/New_York'
  }, {
    label: 'UTC',
    timeZone: 'UTC'
  }, {
    label: 'STO',
    timeZone: 'Europe/Stockholm'
  }, {
    label: 'TYO',
    timeZone: 'Asia/Tokyo'
  }];
  const timeFormat: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  };
  return <Header title="24hr Header World Clock" pageTitleOverride="Home">
      <HeaderWorldClock clockConfigs={clockConfigs} customTimeFormat={timeFormat} />
    </Header>;
}`,...r.parameters?.docs?.source}}};const Q=["Default","TwentyFourHourClocks"];export{e as Default,r as TwentyFourHourClocks,Q as __namedExportsOrder,M as default};
