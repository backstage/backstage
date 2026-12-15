import{j as e}from"./iframe-BZBObgiA.js";import{H as o}from"./Header-gGQ5kcvX.js";import{P as p}from"./Page-DnXBYBLg.js";import{H as r}from"./HeaderLabel-D9acMsS1.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-BkLMjzJZ.js";import"./Box-CmmHBkSw.js";import"./styled-TyPmbUnR.js";import"./Grid-CftrESZV.js";import"./makeStyles-drSQGLLH.js";import"./Breadcrumbs-CqwFctf6.js";import"./index-B9sM2jn7.js";import"./Popover-Bm4FzLdZ.js";import"./Modal-BFBGpRP4.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-9qItfgFK.js";import"./List-bIT8nTf-.js";import"./ListContext-Dz8cW78l.js";import"./ListItem-90uLtDEQ.js";import"./Link-9C0ZPH1r.js";import"./index-CNrH1smk.js";import"./lodash-Kht4WEvb.js";import"./useApp-CsgSpmto.js";import"./index-BogpzMTj.js";import"./useAnalytics-Be6Ju6f6.js";import"./Page-DDcq1U6A.js";import"./useMediaQuery-Dh1b4iuf.js";import"./Tooltip-52RdRNFh.js";import"./Popper-tCOLNO7M.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
