import{j as t}from"./iframe-CPGc5Cov.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-B4FW30eM.js";import{w as l}from"./appWrappers-B-riUqXw.js";import{H as a}from"./Header-DpOKcuhb.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-CaA2-8ej.js";import"./Grid-CmE2cnh-.js";import"./Link-p538hveB.js";import"./index-DcnxARbu.js";import"./lodash-CN_hy5Ts.js";import"./useApp-SsXk2qU3.js";import"./index-CbWSMsk3.js";import"./useAnalytics-CW-c82BR.js";import"./makeStyles-D6pOHXLO.js";import"./WebStorage-CnybyKK0.js";import"./useAsync-OTFHwjPm.js";import"./useMountedState-C0z-VkcE.js";import"./componentData-DupADbds.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-B8bqIKLw.js";import"./useIsomorphicLayoutEffect-DeIWzyKT.js";import"./BUIProvider-Q7WK2m_D.js";import"./Helmet-BdYMfq-n.js";import"./Box-BqhNiprs.js";import"./styled-B_rrHifq.js";import"./Breadcrumbs-D2K-Ht65.js";import"./index-B9sM2jn7.js";import"./Popover-D9cj__Nt.js";import"./Modal-9Vqh5JrY.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CpVdbE6Z.js";import"./List-BGgL5jUV.js";import"./ListContext-B3DQhKkH.js";import"./ListItem-Bn_ZkxsB.js";import"./Page-CWc6J1l5.js";import"./useMediaQuery-DWSxvBVt.js";import"./Tooltip-CxbFnyGl.js";import"./Popper-jgYiPL6g.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
