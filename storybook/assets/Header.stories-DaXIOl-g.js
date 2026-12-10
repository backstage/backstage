import{j as e}from"./iframe-CKNy6aGM.js";import{H as o}from"./Header-CVxTxrlw.js";import{P as p}from"./Page-Zm9YWkUr.js";import{H as r}from"./HeaderLabel-BECdMR_L.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-DYfLlwf2.js";import"./Box-n9X10Iws.js";import"./styled-BvP5Uw3j.js";import"./Grid-BaiVd4J7.js";import"./makeStyles-OwkiU48H.js";import"./Breadcrumbs-HeXg016K.js";import"./index-B9sM2jn7.js";import"./Popover-hN7QTnG8.js";import"./Modal-CSV9byN2.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DkEnoqA7.js";import"./List-CAv-1PVv.js";import"./ListContext-DIaBVsFu.js";import"./ListItem-DuIMaJBb.js";import"./Link-CH6vZLv9.js";import"./index-q9RLiVQs.js";import"./lodash-D4KiLM9j.js";import"./useApp-BwwL18vP.js";import"./index-DF_PWSq3.js";import"./useAnalytics-CF9KG59I.js";import"./Page-CQgNqUGA.js";import"./useMediaQuery-JpecG07E.js";import"./Tooltip-BfPckSxg.js";import"./Popper-DY4ZAz-j.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
