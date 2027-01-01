import{j as t}from"./iframe-CHr1Mr1f.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-CyXTGLMW.js";import{w as l}from"./appWrappers-CVHXokBj.js";import{H as a}from"./Header-C32bcS_l.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-C_ItpF3o.js";import"./Grid-IY0GxIsZ.js";import"./Link-CQPE6qHF.js";import"./index-CEKu_5XJ.js";import"./lodash-BKXc0qWz.js";import"./useApp-p0gqFo6E.js";import"./index-BiPFgPXy.js";import"./useAnalytics-DmKch0fc.js";import"./makeStyles-I4qZRc5T.js";import"./WebStorage-BL7EveDf.js";import"./useAsync-DX_AwLm0.js";import"./useMountedState-B8B2JbaS.js";import"./componentData-BCAeJoHf.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Ck_ceEb7.js";import"./useIsomorphicLayoutEffect-ClUZvO4L.js";import"./openLink-CVvHQPVr.js";import"./BUIProvider-Cepht2Xn.js";import"./Helmet-BlutHV_8.js";import"./Box-CGjaBcsL.js";import"./styled-DzYR3Bc0.js";import"./Breadcrumbs-DphY1IXE.js";import"./index-B9sM2jn7.js";import"./Popover-BnjA4boo.js";import"./Modal-KjjRleZE.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-xwDE_MaT.js";import"./List-Vhe0YpHJ.js";import"./ListContext-ggTsW6Ct.js";import"./ListItem-DBLnvCik.js";import"./Page-B7YTNAro.js";import"./useMediaQuery-B-teBgVw.js";import"./Tooltip-BBt12hHz.js";import"./Popper-C7IZDkEU.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
