import{j as t}from"./iframe-CKNy6aGM.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-DEejJxj8.js";import{w as l}from"./appWrappers-BRC9avVx.js";import{H as a}from"./Header-CVxTxrlw.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-BECdMR_L.js";import"./Grid-BaiVd4J7.js";import"./Link-CH6vZLv9.js";import"./index-q9RLiVQs.js";import"./lodash-D4KiLM9j.js";import"./useApp-BwwL18vP.js";import"./index-DF_PWSq3.js";import"./useAnalytics-CF9KG59I.js";import"./makeStyles-OwkiU48H.js";import"./WebStorage-DSSlhF9K.js";import"./useAsync-DxGzm4ew.js";import"./useMountedState-BRcIvuN1.js";import"./componentData-BM950Y4Z.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-COspdSUC.js";import"./useIsomorphicLayoutEffect-C4cz8-zv.js";import"./BUIProvider-BJ3u6x_Y.js";import"./Helmet-DYfLlwf2.js";import"./Box-n9X10Iws.js";import"./styled-BvP5Uw3j.js";import"./Breadcrumbs-HeXg016K.js";import"./index-B9sM2jn7.js";import"./Popover-hN7QTnG8.js";import"./Modal-CSV9byN2.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DkEnoqA7.js";import"./List-CAv-1PVv.js";import"./ListContext-DIaBVsFu.js";import"./ListItem-DuIMaJBb.js";import"./Page-CQgNqUGA.js";import"./useMediaQuery-JpecG07E.js";import"./Tooltip-BfPckSxg.js";import"./Popper-DY4ZAz-j.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
}`,...r.parameters?.docs?.source}}};const M=["Default","TwentyFourHourClocks"];export{e as Default,r as TwentyFourHourClocks,M as __namedExportsOrder,L as default};
