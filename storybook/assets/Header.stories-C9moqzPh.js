import{j as e}from"./iframe-CpWFrTv6.js";import{H as o}from"./Header-BiHRBM3F.js";import{P as p}from"./Page-BwmwiojL.js";import{H as r}from"./HeaderLabel-ByRQ_mqK.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-Bqzk3dta.js";import"./Box-CnyjrPsv.js";import"./styled-Bx-xf_P6.js";import"./Grid-DhlLsH_3.js";import"./makeStyles-CCPj-u6P.js";import"./Breadcrumbs-ciFVd-Wm.js";import"./index-B9sM2jn7.js";import"./Popover-CiEmr-W3.js";import"./Modal-BgZwdqYa.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-BRtVF6wN.js";import"./List-bF5gwweP.js";import"./ListContext-Cb6NnFp9.js";import"./ListItem-tUNMvU-N.js";import"./Link-DyMed6wB.js";import"./index-DNwdOTNG.js";import"./lodash-dCeCRnk5.js";import"./useApp-Y5vqdHcZ.js";import"./index-D7Tj90YG.js";import"./useAnalytics-DNFcRVyM.js";import"./Page-Cxc8wSvx.js";import"./useMediaQuery-035DxzP3.js";import"./Tooltip-h_Nu5TpF.js";import"./Popper-D3muOjJ_.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
  type: string;
  title: string;
  subtitle: string;
}) => {
  const {
    type
  } = args;
  return <Page themeId={type}>
      <Header {...args}>{labels}</Header>
    </Page>;
}`,...t.parameters?.docs?.source}}};const z=["Default"];export{t as Default,z as __namedExportsOrder,k as default};
