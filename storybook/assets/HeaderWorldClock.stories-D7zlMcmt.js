import{j as t}from"./iframe-qNBXTBGT.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-CoLo7A_T.js";import{w as l}from"./appWrappers-fY49r1ys.js";import{H as a}from"./Header-Cni6Y7N7.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-CZCRJT4q.js";import"./Grid-DHMpcnI4.js";import"./Link-BoSrEe9u.js";import"./index-BONsOiSi.js";import"./lodash-DzIz3-I-.js";import"./useApp-D6u3vTj7.js";import"./index-C7xKpQf5.js";import"./useAnalytics-CxdnFujr.js";import"./makeStyles-NDekU5L0.js";import"./WebStorage-kBiMJcHK.js";import"./useAsync-Cldem7ib.js";import"./useMountedState-DMuEexzy.js";import"./componentData-DCNqOe_n.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-sPvr4qYB.js";import"./useIsomorphicLayoutEffect-DO3KqPK7.js";import"./openLink-BtHwOCBM.js";import"./BUIProvider-B5eYhaW5.js";import"./Helmet-DAij-gJS.js";import"./Box-e0KGXT90.js";import"./styled-DmSSXiWO.js";import"./Breadcrumbs-ChZTYiH_.js";import"./index-B9sM2jn7.js";import"./Popover-CgRx2uJK.js";import"./Modal-CUCkmd34.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CIl5tRzv.js";import"./List-Bw4DSo0K.js";import"./ListContext-Dhvog3c0.js";import"./ListItem-DTw9nVOc.js";import"./Page-BBWVNENZ.js";import"./useMediaQuery-C5hHJKwf.js";import"./Tooltip-BByz_9P9.js";import"./Popper-D0-El8c9.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
