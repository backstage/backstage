import{j as t}from"./iframe-lfC7jl7C.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-P70kIlU5.js";import{w as l}from"./appWrappers-CEkvge8h.js";import{H as a}from"./Header-C29NDExO.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-D1nnm00k.js";import"./Grid-Cm1tal2q.js";import"./Link-CqKVhv17.js";import"./index-PunHDeM8.js";import"./lodash-DqeHHF7v.js";import"./useApp-VuBtZjyr.js";import"./index-DlmPeFV2.js";import"./useAnalytics-DZbBlTdd.js";import"./makeStyles-Bgh-0x3-.js";import"./WebStorage-DBwemLrH.js";import"./useAsync-D-jCH9uK.js";import"./useMountedState-TbjaU7Dy.js";import"./componentData-CsVq9SGO.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-BWJDDyKG.js";import"./useIsomorphicLayoutEffect-DtGdcHlu.js";import"./BUIProvider-DO5sRq4i.js";import"./Helmet-CZ1_dqcu.js";import"./Box-CwMru1Pq.js";import"./styled-aB_792MA.js";import"./Breadcrumbs-CcFn0ej6.js";import"./index-B9sM2jn7.js";import"./Popover-DeReR3C0.js";import"./Modal-DpJLosgn.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DXZ4IKOs.js";import"./List-C8UpW5u0.js";import"./ListContext-B9QR-Z3k.js";import"./ListItem-1cBYsync.js";import"./Page-CgQZ9Rdv.js";import"./useMediaQuery-D2s6nqaZ.js";import"./Tooltip-BLkcWKEc.js";import"./Popper-CIPcxMuE.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
