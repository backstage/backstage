import{j as e,r as o,X as h}from"./iframe-D67aw3Li.js";import{s as y,M as S}from"./api-BziE0AbR.js";import{c as L}from"./SearchResult-DcCwL14y.js";import{S as s}from"./SearchResultList-BR7xy9sO.js";import{S as q}from"./SearchContext-Bx8PAmvs.js";import{L as f}from"./ListItemText-xKQQ3MD0.js";import{H as x}from"./DefaultResultListItem-BAYnXbXz.js";import{C as j}from"./icons-C9pQkV6o.js";import{w as P,c as C}from"./appWrappers-BIY4W_s-.js";import{L as w}from"./ListItem-DF9MjJ6l.js";import{L as A}from"./ListItemIcon-DXyR_als.js";import{c as _}from"./Plugin-9pIQW-Gf.js";import{S as R}from"./Grid-hHCin1Bi.js";import{L as W}from"./Link-CPadkgF-.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-vSj24vIb.js";import"./useAsync-TJfTvce9.js";import"./useMountedState-Cuu9MA2f.js";import"./lodash-BvWCsFeg.js";import"./useElementFilter-DeJGvhzw.js";import"./componentData-Beb8meu5.js";import"./List-B5D3lpjQ.js";import"./ListContext-DPKYQhNC.js";import"./translation-DsrGApXO.js";import"./EmptyState-BcCBgxxY.js";import"./makeStyles-D2lcYxEk.js";import"./Progress-Cp8IeID8.js";import"./LinearProgress-CtP5sv64.js";import"./Box-Dfcnqe3A.js";import"./styled-DMQ-XtRI.js";import"./ResponseErrorPanel-D1VeW2Ls.js";import"./ErrorPanel-BHASRoRp.js";import"./WarningPanel-CHyNQcKz.js";import"./ExpandMore-Cx2klFiA.js";import"./AccordionDetails-klz8Z1WS.js";import"./index-B9sM2jn7.js";import"./Collapse-iCLwEZZG.js";import"./MarkdownContent-BhhgRL0k.js";import"./CopyTextButton-BVKEhuJR.js";import"./useCopyToClipboard-Cd35eb5Q.js";import"./Tooltip-xYzZAfiK.js";import"./useObjectRef-e7rBfUPJ.js";import"./useOverlayTriggerState-CdMOrDkW.js";import"./utils-DRb9aJws.js";import"./useFocusRing-BMSgxXCE.js";import"./number-avcteVDp.js";import"./I18nProvider-DlK0tiUW.js";import"./useControlledState-BNnTBjpA.js";import"./useTooltipTriggerState-CZGdV1pv.js";import"./animation-D5KMiVyx.js";import"./useHover-DovdLoWK.js";import"./ButtonIcon-DXJZ3XYA.js";import"./Button-BsVE6sId.js";import"./Label-BtNbF6bG.js";import"./Hidden-BjsKWBoL.js";import"./useLabel-D_59008U.js";import"./useLabels-DEnQVAHq.js";import"./useButton-rI54whem.js";import"./usePress-BZW3N-l3.js";import"./textSelection-CW86P7W5.js";import"./getMetaValue-Dx0ybEQ7.js";import"./index-Bc2jwloZ.js";import"./Divider-BpffCLlN.js";import"./CodeSnippet-DjX5uC5M.js";import"./useApp-2ogZLnun.js";import"./index-BtXVHX1Z.js";import"./WebStorage-D0bYjfNY.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-BPc84k1b.js";import"./useIsomorphicLayoutEffect-CAgXwFmj.js";import"./BUIProvider-B-mcGw7P.js";import"./useRouteRef-KNguXhZ6.js";import"./index-Beq-tiRf.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
}`,...d.parameters?.docs?.source}}};const rt=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,rt as __namedExportsOrder,tt as default};
