import{j as t}from"./iframe-DTXOtOZy.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-nslYnd-K.js";import{w as l}from"./appWrappers-BlVN5B43.js";import{H as a}from"./Header-DJg_4Qvo.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-DzS0FPnj.js";import"./Grid-DbFu5UFc.js";import"./Link-Dste1sG0.js";import"./index-DUi14rSv.js";import"./lodash-BeHbDZ77.js";import"./useApp-8AqWzNfy.js";import"./index-jYZ2XcOv.js";import"./useAnalytics-Dlg4zNIP.js";import"./makeStyles-DppgwICK.js";import"./WebStorage-DGeJAGI8.js";import"./useAsync-BVVmfDvd.js";import"./useMountedState-CRYJXCha.js";import"./componentData-Bp4IvBDU.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-AGBTX765.js";import"./useIsomorphicLayoutEffect-DSdMyA_h.js";import"./openLink-6FD6YHd-.js";import"./BUIProvider-dY7GrwJv.js";import"./Helmet-DDiVnshE.js";import"./Box-DanvFdsO.js";import"./styled-DdbttJ-v.js";import"./Breadcrumbs-CREflKA0.js";import"./index-B9sM2jn7.js";import"./Popover-BpTv8o3r.js";import"./Modal-wmlAg_tO.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-QMwL3Gs8.js";import"./List-B0yuvf42.js";import"./ListContext-DCt4BUUz.js";import"./ListItem-DomS8I0E.js";import"./Page-VQ5JJwcL.js";import"./useMediaQuery-DWGEtYGa.js";import"./Tooltip-DdP-m5P4.js";import"./Popper-6knIaRYh.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
