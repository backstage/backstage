import{j as t}from"./iframe-CkqJZGvY.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-Ce-xK3Rb.js";import{w as l}from"./appWrappers-CIWSWQ01.js";import{H as a}from"./Header-CIr2UAnc.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-BarTBS6I.js";import"./Grid-DEmIhedq.js";import"./Link-BWrr9tCW.js";import"./index-Cz2ax-aX.js";import"./lodash-CIjNhBDi.js";import"./useApp-D3xTIluV.js";import"./index-Du8qmEem.js";import"./useAnalytics-BcWil2qg.js";import"./makeStyles-Ckyf9SQk.js";import"./WebStorage-DvX6Buk-.js";import"./useAsync-2Jg0Mrej.js";import"./useMountedState-kjtWNSL_.js";import"./componentData-Ccybg_eK.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-54PfpAez.js";import"./useIsomorphicLayoutEffect-xvoD7YA8.js";import"./BUIProvider-CtbIsTM_.js";import"./Helmet-VvQPDST1.js";import"./Box-D09ahxGp.js";import"./styled-CaK7pcxh.js";import"./Breadcrumbs-DSRvb3DM.js";import"./index-B9sM2jn7.js";import"./Popover-Ch3eO4OD.js";import"./Modal-55tjZnQE.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DxNtFpfW.js";import"./List-BqXguQr2.js";import"./ListContext-CK9Y5H2g.js";import"./ListItem-r477JF0J.js";import"./Page-CWoLS1EL.js";import"./useMediaQuery-Y216UDUh.js";import"./Tooltip-jVjpZTNh.js";import"./Popper-BRg7SU4l.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
