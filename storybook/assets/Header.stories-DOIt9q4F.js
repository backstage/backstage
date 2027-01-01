import{j as e}from"./iframe-CHr1Mr1f.js";import{H as o}from"./Header-C32bcS_l.js";import{P as p}from"./Page-DoM43hl3.js";import{H as r}from"./HeaderLabel-C_ItpF3o.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-BlutHV_8.js";import"./Box-CGjaBcsL.js";import"./styled-DzYR3Bc0.js";import"./Grid-IY0GxIsZ.js";import"./makeStyles-I4qZRc5T.js";import"./Breadcrumbs-DphY1IXE.js";import"./index-B9sM2jn7.js";import"./Popover-BnjA4boo.js";import"./Modal-KjjRleZE.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-xwDE_MaT.js";import"./List-Vhe0YpHJ.js";import"./ListContext-ggTsW6Ct.js";import"./ListItem-DBLnvCik.js";import"./Link-CQPE6qHF.js";import"./index-CEKu_5XJ.js";import"./lodash-BKXc0qWz.js";import"./useApp-p0gqFo6E.js";import"./index-BiPFgPXy.js";import"./useAnalytics-DmKch0fc.js";import"./Page-B7YTNAro.js";import"./useMediaQuery-B-teBgVw.js";import"./Tooltip-BBt12hHz.js";import"./Popper-C7IZDkEU.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
