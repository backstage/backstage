import{j as e,r as o,Y as h}from"./iframe-b-099oUY.js";import{s as y,M as S}from"./api-ChUDAVeG.js";import{c as L}from"./SearchResult-FU7rnfVw.js";import{S as s}from"./SearchResultList-B9svu8NB.js";import{S as q}from"./SearchContext-BX-Cd2zG.js";import{L as f}from"./ListItemText-CwR6rwnV.js";import{H as x}from"./DefaultResultListItem-BUDSnmxt.js";import{C as j}from"./icons-YgTGKX_L.js";import{w as P,c as C}from"./appWrappers-DmT_EeBt.js";import{L as w}from"./ListItem-DuE5etL6.js";import{L as A}from"./ListItemIcon-BSFRGpg1.js";import{c as _}from"./Plugin-DJT1PQZq.js";import{S as R}from"./Grid-OGU4AuxV.js";import{L as W}from"./Link-M6rUis4h.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-BGNytMQe.js";import"./useAsync-Bnw54Jji.js";import"./useMountedState-D5odrCO1.js";import"./lodash-BeFDzT7c.js";import"./useElementFilter-DrErIfC5.js";import"./componentData-Dncru8FE.js";import"./List-EeozQLm1.js";import"./ListContext-DexBsrCf.js";import"./translation-C95ldr5j.js";import"./EmptyState-h6BxtcKx.js";import"./makeStyles-nA4O9eDo.js";import"./Progress-DJgwLS7t.js";import"./LinearProgress-B5WN3UBD.js";import"./Box-D9XveD31.js";import"./styled-DFOIeRYe.js";import"./ResponseErrorPanel-BhR5sl1V.js";import"./ErrorPanel-DzZxiI1F.js";import"./WarningPanel-83ag-J5e.js";import"./ExpandMore-HR2SiKQx.js";import"./AccordionDetails-C4yLOtRk.js";import"./index-B9sM2jn7.js";import"./Collapse-B4fJSJKl.js";import"./MarkdownContent-DyvzZSt7.js";import"./CopyTextButton-C_ctjEo-.js";import"./useCopyToClipboard-B2W9BhC5.js";import"./Tooltip-BNCfdWoF.js";import"./useObjectRef-_cdZxeHN.js";import"./useOverlayTriggerState-Xy90ppLo.js";import"./utils-BcZOjE46.js";import"./filterDOMProps-BvJXCKk3.js";import"./openLink-CkS9OkJI.js";import"./number-D6TiGdqC.js";import"./I18nProvider-WUSs6ely.js";import"./useFocusRing-DbrzlkJ5.js";import"./useControlledState-DvSs12Vx.js";import"./useTooltipTriggerState-Bhp3BxX8.js";import"./animation-CUwLXcdR.js";import"./useHover-BrchwSoU.js";import"./ButtonIcon-CM-TJ3fY.js";import"./Button-Bv1Wc5wI.js";import"./Label-BpceP1C4.js";import"./Hidden-MtBgmG93.js";import"./useLabel-CzpsDhnF.js";import"./useLabels-8WjaigwA.js";import"./useButton-DCNMhMhO.js";import"./usePress-DwJdzKr6.js";import"./textSelection-f2as41uh.js";import"./getMetaValue-5TgIQIFF.js";import"./index-DCxf5UiJ.js";import"./Divider-BRyZz7V7.js";import"./CodeSnippet-P-KShBlZ.js";import"./useApp-CTv_aIDl.js";import"./index-BXF8Aip-.js";import"./WebStorage-DVUelP9W.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-OQdFa9c0.js";import"./useIsomorphicLayoutEffect-F3m3ncHL.js";import"./BUIProvider-Z9tRFW02.js";import"./useRouteRef-BpSEAFWW.js";import"./index-C3PzfHZq.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
  return <SearchContextProvider>
      <SearchResultList />
    </SearchContextProvider>;
}`,...n.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <SearchResultList query={query} />;
}`,...a.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {})
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...c.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {
      throw new Error();
    })
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...u.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} noResultsComponent={<ListItemText primary="No results were found" />} />
    </TestApiProvider>;
}`,...p.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['custom']
  });
  return <SearchResultList query={query} renderResultItem={({
    type,
    document,
    highlight,
    rank
  }) => {
    switch (type) {
      case 'custom':
        return <CustomResultListItem key={document.location} icon={<CatalogIcon />} result={document} highlight={highlight} rank={rank} />;
      default:
        return <DefaultResultListItem key={document.location} result={document} />;
    }
  }} />;
}`,...l.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  const plugin = createPlugin({
    id: 'plugin'
  });
  const DefaultSearchResultListItem = plugin.provide(createSearchResultListItemExtension({
    name: 'DefaultResultListItem',
    component: async () => DefaultResultListItem
  }));
  return <SearchResultList query={query}>
      <DefaultSearchResultListItem />
    </SearchResultList>;
}`,...d.parameters?.docs?.source}}};const ot=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,ot as __namedExportsOrder,st as default};
