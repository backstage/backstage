import{j as e}from"./iframe-CRjrwID-.js";import{H as o}from"./Header-RzfXMk0J.js";import{P as p}from"./Page-CEyQqq7u.js";import{H as r}from"./HeaderLabel-DfNy1O6T.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-B3TJXGT0.js";import"./Box-9Fv7TauT.js";import"./styled-DvfUB9w5.js";import"./Grid-Dmk3TjEu.js";import"./makeStyles-BFJc3IGj.js";import"./Breadcrumbs-Up4O9ntr.js";import"./index-B9sM2jn7.js";import"./Popover-CTjBJDxw.js";import"./Modal-BpxxqVzz.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-B66D2ry6.js";import"./List-CCGJPhUc.js";import"./ListContext-BgW5enBU.js";import"./ListItem-B7Ne2lEC.js";import"./Link-CBfEz2I7.js";import"./index-Ddt8zIMq.js";import"./lodash-CvF2oDok.js";import"./useApp-ChqQsVVK.js";import"./index-C34_sPrG.js";import"./useAnalytics-BwG52NMh.js";import"./Page-BZUY0Fx-.js";import"./useMediaQuery-BWlo8G1p.js";import"./Tooltip-CsNO3q7s.js";import"./Popper-DapqY02C.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
