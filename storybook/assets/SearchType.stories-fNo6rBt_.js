import{aJ as h,aK as y,aL as T,aM as x,X as S,j as e,P as _,Y as V}from"./iframe-CpWFrTv6.js";import{M as j}from"./MenuBook-D1B9gDSd.js";import{S as u}from"./SearchType-BoPhNg33.js";import{s as g,M as P}from"./api-CEKENfOd.js";import{S as R}from"./SearchContext-jLls_vRM.js";import{S as m}from"./Grid-DhlLsH_3.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-BvJ5njRe.js";import"./useAsync-C2SvNIhW.js";import"./useMountedState-Ba0ZEmvz.js";import"./translation-B8FrTb-0.js";import"./Box-CnyjrPsv.js";import"./styled-Bx-xf_P6.js";import"./AccordionDetails-Cm7w17Ko.js";import"./index-B9sM2jn7.js";import"./Collapse-C-ygiXrm.js";import"./List-bF5gwweP.js";import"./ListContext-Cb6NnFp9.js";import"./Separator-Bz3lofdk.js";import"./Separator-CUJZv3av.js";import"./utils-CDT9tY2S.js";import"./useObjectRef-Dh2gEfa6.js";import"./filterDOMProps-B_LRQ0gi.js";import"./openLink-CRSUmF9H.js";import"./CollectionBuilder-Cb0-NFfG.js";import"./Hidden-Dcs5W3HO.js";import"./ListItem-tUNMvU-N.js";import"./ListItemIcon-uMxfDcPj.js";import"./ListItemText-C0E4OBOJ.js";import"./makeStyles-CCPj-u6P.js";import"./Tabs-D6pAigEM.js";import"./KeyboardArrowRight-CzCaNI-u.js";import"./FormLabel-CUVEt88H.js";import"./formControlState-D-xXYKV6.js";import"./InputLabel-Cbxl4BoO.js";import"./Select-CqHs7uFL.js";import"./Popover-CiEmr-W3.js";import"./Modal-BgZwdqYa.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-BRtVF6wN.js";import"./MenuItem-CC6jPoyK.js";import"./Checkbox-BrFmqdIL.js";import"./SwitchBase-2X4bPD49.js";import"./Chip-zUQhzBmn.js";import"./useAnalytics-DNFcRVyM.js";import"./lodash-dCeCRnk5.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),Pe={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchType name="Search type" values={values} defaultValue={values[0]} />
    </Paper>;
}`,...t.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Accordion name="Result Types" defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One',
    icon: <CatalogIcon />
  }, {
    value: 'value-2',
    name: 'Value Two',
    icon: <DocsIcon />
  }, {
    value: 'value-3',
    name: 'Value Three',
    icon: <UsersGroupsIcon />
  }]} />;
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Tabs defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One'
  }, {
    value: 'value-2',
    name: 'Value Two'
  }, {
    value: 'value-3',
    name: 'Value Three'
  }]} />;
}`,...s.parameters?.docs?.source}}};const Re=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,Re as __namedExportsOrder,Pe as default};
